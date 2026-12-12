import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createSatelliteService, parseSatcatCsv, parseTleGroup, SATCAT_URL, SATELLITE_GROUPS, gpUrl, startWarming } from '../src/satellites.ts';
import { openSatDb } from '../src/satDb.ts';
import { fakeClock, fakeFetch, fixture, startApp, type FakeReply } from './helpers.ts';

const DEBRIS_TLE = fixture('debris-sample.tle');
const SATCAT = fixture('satcat-sample.csv');
const HOUR = 60 * 60 * 1000;

describe('parseTleGroup', () => {
  it('parses each three-line record with its NORAD ID from line 1', () => {
    const recs = parseTleGroup(DEBRIS_TLE);
    expect(recs).toHaveLength(3);
    expect(recs[0]).toMatchObject({ noradId: 24946, name: 'IRIDIUM 33' });
    expect(recs[1]!.noradId).toBe(33773);
    expect(recs[2]!.line2.startsWith('2 33775')).toBe(true);
  });

  it('skips a broken record and keeps the rest', () => {
    const lines = DEBRIS_TLE.trim().split('\n');
    const broken = [...lines.slice(0, 2), ...lines.slice(3)].join('\n'); // first record lost its line 2
    expect(parseTleGroup(broken).map((r) => r.noradId)).toEqual([33773, 33775]);
  });
});

describe('parseSatcatCsv', () => {
  it('reads the catalogue fields for STARLINK-1008', () => {
    const s = parseSatcatCsv(SATCAT).get(44714)!;
    expect(s).toEqual({
      noradId: 44714, objectId: '2019-074B', type: 'PAY', owner: 'US', launchDate: '2019-11-11',
      opsStatus: 'P', apogeeKm: 356, perigeeKm: 350, inclinationDeg: 53.14, rcsM2: null, periodMin: 91.6,
    });
  });

  it('reads the radar cross section (RCS) in m² (F020)', () => {
    const cat = parseSatcatCsv(SATCAT);
    expect(cat.get(24946)!.rcsM2).toBe(2.519);
    expect(cat.get(25544)!.rcsM2).toBe(399.0524);
    expect(cat.get(44714)!.rcsM2).toBeNull();
  });

  it('gives a null RCS when the value is not a number (F020)', () => {
    const csv = SATCAT.split('\n')[0] + '\nODD,2001-001A,99999,DEB,,PRC,2001-01-01,X,,90,50,500,400,N/A,,EA,ORB\n';
    expect(parseSatcatCsv(csv).get(99999)!.rcsM2).toBeNull();
  });

  it('handles quoted fields that contain commas', () => {
    const csv = SATCAT.split('\n')[0] + '\n"ODD, NAME",2001-001A,99999,DEB,,PRC,2001-01-01,X,,90,50,500,400,,,EA,ORB\n';
    const s = parseSatcatCsv(csv).get(99999)!;
    expect(s.type).toBe('DEB');
    expect(s.owner).toBe('PRC');
  });
});

describe('SATELLITE_GROUPS', () => {
  it('allows exactly the groups the web app offers, plus debris', () => {
    // Same list is pinned in apps/web/src/satelliteGroups.test.ts.
    expect(Object.keys(SATELLITE_GROUPS).sort()).toEqual(['active', 'brightest', 'debris', 'gps', 'oneweb', 'starlink']);
  });
});

describe('GET /api/satellites', () => {
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  afterEach(async () => { await app?.close(); app = undefined; });

  function upstream(fail: () => boolean = () => false) {
    return fakeFetch((url): FakeReply => {
      if (fail()) return { error: new TypeError('fetch failed') };
      if (url === SATCAT_URL) return { body: SATCAT };
      if (url === gpUrl('iridium-33-debris')) return { body: DEBRIS_TLE };
      if (url.includes('GROUP=')) return { body: '' }; // other debris groups: empty in this test
      return { status: 404 };
    });
  }

  it('downloads the debris groups and SATCAT, and joins them by NORAD ID', async () => {
    const fetchFn = upstream();
    app = await startApp({ fetchFn, now: fakeClock().now, db: openSatDb(':memory:') });
    const res = await app.get('/api/satellites?group=debris');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.group).toBe('debris');
    expect(body.count).toBe(3);
    expect(body.stale).toBe(false);
    const piece = body.objects.find((o: { noradId: number }) => o.noradId === 24946);
    expect(piece).toMatchObject({ name: 'IRIDIUM 33', type: 'PAY', owner: 'US', apogeeKm: 781, rcsM2: 2.519 });
    const urls = fetchFn.mock.calls.map((c) => String(c[0]));
    expect(urls.filter((u) => u === SATCAT_URL)).toHaveLength(1);
    expect(urls.filter((u) => u.includes('GROUP='))).toHaveLength(4);
  });

  it('keeps GP data for 2 hours and SATCAT for 24 hours', async () => {
    const clock = fakeClock();
    const fetchFn = upstream();
    app = await startApp({ fetchFn, now: clock.now, db: openSatDb(':memory:') });
    await app.get('/api/satellites?group=debris');
    clock.advance(2 * HOUR - 1);
    await app.get('/api/satellites?group=debris');
    expect(fetchFn).toHaveBeenCalledTimes(5);
    clock.advance(1);
    await app.get('/api/satellites?group=debris');
    const urls = fetchFn.mock.calls.map((c) => String(c[0]));
    expect(urls.filter((u) => u === SATCAT_URL)).toHaveLength(1);
    expect(urls.filter((u) => u.includes('GROUP='))).toHaveLength(8);
  });

  it('serves stored data with stale true when a refresh fails', async () => {
    const clock = fakeClock();
    let down = false;
    app = await startApp({ fetchFn: upstream(() => down), now: clock.now, db: openSatDb(':memory:') });
    await app.get('/api/satellites?group=debris');
    down = true;
    clock.advance(3 * HOUR);
    const body = await (await app.get('/api/satellites?group=debris')).json();
    expect(body.stale).toBe(true);
    expect(body.count).toBe(3);
  });

  it('serves stored data after a restart without calling upstream while fresh', async () => {
    const clock = fakeClock();
    const db = openSatDb(':memory:');
    app = await startApp({ fetchFn: upstream(), now: clock.now, db });
    await app.get('/api/satellites?group=debris');
    await app.close();
    const second = upstream();
    app = await startApp({ fetchFn: second, now: clock.now, db }); // same database, new app
    const body = await (await app.get('/api/satellites?group=debris')).json();
    expect(body.count).toBe(3);
    expect(second).not.toHaveBeenCalled();
  });

  it('returns 503 when upstream is down and nothing is stored', async () => {
    app = await startApp({ fetchFn: upstream(() => true), now: fakeClock().now, db: openSatDb(':memory:') });
    const res = await app.get('/api/satellites?group=debris');
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'Satellite data unavailable' });
  });

  it('returns 400 for an unknown group without calling upstream', async () => {
    const fetchFn = upstream();
    app = await startApp({ fetchFn, now: fakeClock().now, db: openSatDb(':memory:') });
    expect((await app.get('/api/satellites?group=nonsense')).status).toBe(400);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('keeps objects missing from SATCAT, with null details', async () => {
    const fetchFn = fakeFetch((url) =>
      url === SATCAT_URL ? { body: SATCAT.split('\n')[0] + '\n' } : url === gpUrl('visual') ? { body: DEBRIS_TLE } : { status: 404 },
    );
    app = await startApp({ fetchFn, now: fakeClock().now, db: openSatDb(':memory:') });
    const body = await (await app.get('/api/satellites?group=brightest')).json();
    expect(body.count).toBe(3);
    expect(body.objects[0].type).toBeNull();
  });
});

describe('satcat RCS storage (F020)', () => {
  it('stores RCS and returns it with the group objects', () => {
    const db = openSatDb(':memory:');
    db.saveGroup('iridium-33-debris', parseTleGroup(DEBRIS_TLE), 0);
    db.saveSatcat(parseSatcatCsv(SATCAT).values(), 0);
    const objs = db.loadGroups(['iridium-33-debris']);
    expect(objs.find((o) => o.noradId === 33773)!.rcsM2).toBe(0.4937);
  });

  it('adds the rcs column to an older database and forces a SATCAT download', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'satdb-')), 'old.db');
    const old = new DatabaseSync(path);
    old.exec(`
      CREATE TABLE gp (group_name TEXT NOT NULL, norad_id INTEGER NOT NULL, name TEXT NOT NULL,
        line1 TEXT NOT NULL, line2 TEXT NOT NULL, PRIMARY KEY (group_name, norad_id));
      CREATE TABLE satcat (norad_id INTEGER PRIMARY KEY, object_id TEXT, type TEXT, owner TEXT, launch_date TEXT,
        ops_status TEXT, apogee REAL, perigee REAL, inclination REAL);
      CREATE TABLE fetch_log (source TEXT PRIMARY KEY, fetched_at INTEGER NOT NULL);
      INSERT INTO fetch_log VALUES ('satcat', 123), ('gp:iridium-33-debris', 123);
    `);
    old.close();
    const db = openSatDb(path);
    expect(db.lastFetched('satcat')).toBeUndefined();
    expect(db.lastFetched('gp:iridium-33-debris')).toBe(123);
    db.saveSatcat(parseSatcatCsv(SATCAT).values(), 1);
    db.saveGroup('iridium-33-debris', parseTleGroup(DEBRIS_TLE), 1);
    expect(db.loadGroups(['iridium-33-debris']).find((o) => o.noradId === 33775)!.rcsM2).toBe(0.148);
  });
});

describe('satcat orbital period (F026)', () => {
  it('reads PERIOD in minutes', () => {
    const cat = parseSatcatCsv(SATCAT);
    expect(cat.get(25544)!.periodMin).toBe(92.92);
    expect(cat.get(24946)!.periodMin).toBe(100.33);
    const csv = SATCAT.split('\n')[0] + '\nODD,2001-001A,99999,DEB,,PRC,2001-01-01,X,,,50,500,400,,,EA,ORB\n';
    expect(parseSatcatCsv(csv).get(99999)!.periodMin).toBeNull();
  });

  it('adds the period column to an older database and forces a SATCAT download', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'satdb-')), 'old.db');
    const old = new DatabaseSync(path);
    old.exec(`
      CREATE TABLE satcat (norad_id INTEGER PRIMARY KEY, object_id TEXT, type TEXT, owner TEXT, launch_date TEXT,
        ops_status TEXT, apogee REAL, perigee REAL, inclination REAL, rcs REAL);
      CREATE TABLE fetch_log (source TEXT PRIMARY KEY, fetched_at INTEGER NOT NULL);
      INSERT INTO fetch_log VALUES ('satcat', 123);
    `);
    old.close();
    const db = openSatDb(path);
    expect(db.lastFetched('satcat')).toBeUndefined();
    db.saveSatcat(parseSatcatCsv(SATCAT).values(), 1);
    db.saveGroup('iridium-33-debris', parseTleGroup(DEBRIS_TLE), 1);
    expect(db.loadGroups(['iridium-33-debris']).find((o) => o.noradId === 24946)!.periodMin).toBe(100.33);
  });
});

describe('cache warming (F048)', () => {
  const GROUPS = ['visual', 'gps-ops', 'oneweb', 'starlink', 'active',
    'fengyun-1c-debris', 'cosmos-2251-debris', 'iridium-33-debris', 'cosmos-1408-debris'];

  /** Every group answers with the three debris records; SATCAT with the sample catalogue. */
  function upstream(opts: { fail?: (url: string) => boolean; delayMs?: number } = {}) {
    return fakeFetch((url): FakeReply => {
      if (opts.fail?.(url)) return { error: new TypeError('fetch failed') };
      if (url === SATCAT_URL) return { body: SATCAT, delayMs: opts.delayMs };
      if (url.includes('GROUP=')) return { body: DEBRIS_TLE, delayMs: opts.delayMs };
      return { status: 404 };
    });
  }

  function service(fetchFn: ReturnType<typeof upstream>, clock = fakeClock(), onError = vi.fn()) {
    const db = openSatDb(':memory:');
    return { db, clock, onError, svc: createSatelliteService({ db: () => db, fetchFn, now: clock.now, onError }) };
  }

  const urls = (fetchFn: ReturnType<typeof upstream>) => fetchFn.mock.calls.map((c) => String(c[0]));

  it('downloads SATCAT and all 9 CelesTrak groups once on an empty database', async () => {
    const fetchFn = upstream();
    const { svc } = service(fetchFn);
    await svc.warm();
    expect(fetchFn).toHaveBeenCalledTimes(10);
    expect(urls(fetchFn).filter((u) => u === SATCAT_URL)).toHaveLength(1);
    for (const g of GROUPS) expect(urls(fetchFn).filter((u) => u === gpUrl(g))).toHaveLength(1);
  });

  it('serves a warmed group without another upstream call', async () => {
    const fetchFn = upstream();
    const { db, clock, svc } = service(fetchFn);
    await svc.warm();
    const app = await startApp({ fetchFn, now: clock.now, db, satellites: svc });
    try {
      const body = await (await app.get('/api/satellites?group=debris')).json();
      expect(body.count).toBe(3);
      expect(fetchFn).toHaveBeenCalledTimes(10);
    } finally {
      await app.close();
    }
  });

  it('downloads nothing while fresh, the groups after 2 hours and SATCAT after 24 hours', async () => {
    const fetchFn = upstream();
    const { clock, svc } = service(fetchFn);
    await svc.warm();
    clock.advance(HOUR);
    await svc.warm();
    expect(fetchFn).toHaveBeenCalledTimes(10);
    clock.advance(HOUR);
    await svc.warm();
    expect(fetchFn).toHaveBeenCalledTimes(19);
    expect(urls(fetchFn).filter((u) => u === SATCAT_URL)).toHaveLength(1);
    clock.advance(22 * HOUR);
    await svc.warm();
    expect(fetchFn).toHaveBeenCalledTimes(29);
    expect(urls(fetchFn).filter((u) => u === SATCAT_URL)).toHaveLength(2);
  });

  it('downloads one source at a time', async () => {
    let inFlight = 0;
    let most = 0;
    const inner = upstream({ delayMs: 10 });
    const fetchFn = vi.fn(async (input: string | URL | Request) => {
      inFlight++;
      most = Math.max(most, inFlight);
      try { return await inner(input); } finally { inFlight--; }
    });
    const db = openSatDb(':memory:');
    await createSatelliteService({ db: () => db, fetchFn, now: fakeClock().now }).warm();
    expect(fetchFn).toHaveBeenCalledTimes(10);
    expect(most).toBe(1);
  });

  it('shares a download with a request for the same group', async () => {
    const fetchFn = upstream({ delayMs: 5 });
    const { svc } = service(fetchFn);
    const warming = svc.warm();
    const result = await svc.get('debris');
    await warming;
    expect(result.objects).toHaveLength(3);
    expect(urls(fetchFn).filter((u) => u === gpUrl('iridium-33-debris'))).toHaveLength(1);
    expect(urls(fetchFn).filter((u) => u === SATCAT_URL)).toHaveLength(1);
  });

  it('keeps going when one group fails, keeps its stored copy, and tries it again next time', async () => {
    let starlinkDown = false;
    const fetchFn = upstream({ fail: (u) => starlinkDown && u === gpUrl('starlink') });
    const { db, clock, onError, svc } = service(fetchFn);
    await svc.warm();
    expect(db.loadGroups(['starlink'])).toHaveLength(3);
    starlinkDown = true;
    clock.advance(2 * HOUR);
    await svc.warm();
    expect(fetchFn).toHaveBeenCalledTimes(19); // all 9 groups were tried, SATCAT still fresh
    expect(onError).toHaveBeenCalledTimes(1);
    expect(db.loadGroups(['starlink'])).toHaveLength(3);
    starlinkDown = false;
    await svc.warm();
    expect(urls(fetchFn).slice(19)).toEqual([gpUrl('starlink')]);
  });

  it('startWarming warms at once, then every 5 minutes, and stop() clears the timer', async () => {
    const warm = vi.fn(async () => {});
    const handle = { unref: vi.fn() };
    const setIntervalFn = vi.fn(() => handle);
    const clearIntervalFn = vi.fn();
    const warmer = startWarming({ warm }, { setInterval: setIntervalFn, clearInterval: clearIntervalFn });
    expect(warm).toHaveBeenCalledTimes(1);
    expect(setIntervalFn).toHaveBeenCalledTimes(1);
    const [callback, ms] = setIntervalFn.mock.calls[0] as unknown as [() => void, number];
    expect(ms).toBe(300000);
    callback();
    expect(warm).toHaveBeenCalledTimes(2);
    warmer.stop();
    expect(clearIntervalFn).toHaveBeenCalledWith(handle);
  });
});
