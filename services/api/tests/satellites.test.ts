import { describe, it, expect, afterEach } from 'vitest';
import { parseSatcatCsv, parseTleGroup, SATCAT_URL, SATELLITE_GROUPS, gpUrl } from '../src/satellites.ts';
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
      opsStatus: 'P', apogeeKm: 356, perigeeKm: 350, inclinationDeg: 53.14,
    });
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
    expect(piece).toMatchObject({ name: 'IRIDIUM 33', type: 'PAY', owner: 'US', apogeeKm: 781 });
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
