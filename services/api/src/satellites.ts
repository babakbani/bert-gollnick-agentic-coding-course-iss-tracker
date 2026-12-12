// Satellite and debris groups from CelesTrak (F014): parsing and refresh rules.
import { fetchText, type FetchFn } from './cache.ts';
import type { SatDb, StoredObject } from './satDb.ts';

export const GP_TTL_MS = 2 * 60 * 60 * 1000; // CelesTrak: each group at most once every 2 hours
export const SATCAT_TTL_MS = 24 * 60 * 60 * 1000;
export const WARM_INTERVAL_MS = 5 * 60 * 1000; // F048: how often the background warmer checks
export const SATCAT_URL = 'https://celestrak.org/pub/satcat.csv';
export const gpUrl = (group: string) => `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=tle`;

/** Our group names (the API allow-list) mapped to CelesTrak groups. */
export const SATELLITE_GROUPS: Record<string, string[]> = {
  brightest: ['visual'],
  gps: ['gps-ops'],
  oneweb: ['oneweb'],
  starlink: ['starlink'],
  active: ['active'],
  debris: ['fengyun-1c-debris', 'cosmos-2251-debris', 'iridium-33-debris', 'cosmos-1408-debris'],
};

export interface TleRecord {
  noradId: number;
  name: string;
  line1: string;
  line2: string;
}

export interface SatcatEntry {
  noradId: number;
  objectId: string | null;
  type: string | null;
  owner: string | null;
  launchDate: string | null;
  opsStatus: string | null;
  apogeeKm: number | null;
  perigeeKm: number | null;
  inclinationDeg: number | null;
  rcsM2: number | null; // radar cross section in m², a rough size guide (F020)
  periodMin: number | null; // minutes per orbit (F026)
}

/** Three-line TLE text to records; a record with a missing or malformed line is skipped. */
export function parseTleGroup(text: string): TleRecord[] {
  const lines = text.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim() !== '');
  const out: TleRecord[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l1 = lines[i]!;
    const l2 = lines[i + 1];
    if (!l1.startsWith('1 ') || !l2?.startsWith('2 ') || l1.length < 60 || l2.length < 60) continue;
    const noradId = Number(l1.slice(2, 7));
    if (!Number.isInteger(noradId) || l2.slice(2, 7).trim() !== l1.slice(2, 7).trim()) continue;
    const prev = lines[i - 1];
    const name = prev && !prev.startsWith('1 ') && !prev.startsWith('2 ') ? prev.trim() : String(noradId);
    out.push({ noradId, name, line1: l1, line2: l2 });
    i++;
  }
  return out;
}

/** Split one CSV line, respecting double-quoted fields. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

/** CelesTrak satcat.csv to entries keyed by NORAD ID. */
export function parseSatcatCsv(text: string): Map<number, SatcatEntry> {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const header = splitCsvLine(lines[0] ?? '');
  const col = (name: string) => header.indexOf(name);
  const idx = {
    id: col('NORAD_CAT_ID'), objectId: col('OBJECT_ID'), type: col('OBJECT_TYPE'), owner: col('OWNER'),
    launch: col('LAUNCH_DATE'), ops: col('OPS_STATUS_CODE'), apogee: col('APOGEE'), perigee: col('PERIGEE'),
    incl: col('INCLINATION'), rcs: col('RCS'), period: col('PERIOD'),
  };
  if (idx.id < 0) throw new Error('satcat: NORAD_CAT_ID column missing');
  const str = (v: string | undefined) => (v === undefined || v === '' ? null : v);
  const num = (v: string | undefined) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const out = new Map<number, SatcatEntry>();
  for (const line of lines.slice(1)) {
    const f = splitCsvLine(line);
    const noradId = Number(f[idx.id]);
    if (!Number.isInteger(noradId)) continue;
    out.set(noradId, {
      noradId,
      objectId: str(f[idx.objectId]),
      type: str(f[idx.type]),
      owner: str(f[idx.owner]),
      launchDate: str(f[idx.launch]),
      opsStatus: f[idx.ops] ?? null, // "" means unknown, which is meaningful
      apogeeKm: num(f[idx.apogee]),
      perigeeKm: num(f[idx.perigee]),
      inclinationDeg: num(f[idx.incl]),
      rcsM2: num(f[idx.rcs]),
      periodMin: num(f[idx.period]),
    });
  }
  return out;
}

export interface GroupResult {
  objects: StoredObject[];
  fetchedAt: number;
  stale: boolean;
}

export class GroupUnavailableError extends Error {}

/**
 * Refreshes whatever is out of date for `group` (lazily, within CelesTrak's limits), then
 * returns the stored objects. Failed refreshes fall back to stored data (stale: true).
 */
export function createSatelliteService({ db, fetchFn, now, onError }: {
  db: () => SatDb;
  fetchFn: FetchFn;
  now: () => number;
  onError?: (err: unknown) => void;
}) {
  const inFlight = new Map<string, Promise<boolean>>();

  /** Run `load` if `source` is older than `ttl`; resolves to false if it failed. Shared between callers. */
  function refresh(source: string, ttl: number, load: () => Promise<void>): Promise<boolean> {
    const last = db().lastFetched(source);
    if (last !== undefined && now() - last < ttl) return Promise.resolve(true);
    let p = inFlight.get(source);
    if (!p) {
      p = load()
        .then(() => true)
        .catch((err) => {
          onError?.(err);
          return false;
        })
        .finally(() => inFlight.delete(source));
      inFlight.set(source, p);
    }
    return p;
  }

  const refreshSatcat = () =>
    refresh('satcat', SATCAT_TTL_MS, async () => {
      db().saveSatcat(parseSatcatCsv(await fetchText(fetchFn, SATCAT_URL, 60_000)).values(), now());
    });
  const refreshGroup = (g: string) =>
    refresh(`gp:${g}`, GP_TTL_MS, async () => {
      db().saveGroup(g, parseTleGroup(await fetchText(fetchFn, gpUrl(g), 30_000)), now());
    });

  return {
    async get(group: string): Promise<GroupResult> {
      const sources = SATELLITE_GROUPS[group];
      if (!sources) throw new RangeError(`unknown group ${group}`);
      const results = await Promise.all([refreshSatcat(), ...sources.map(refreshGroup)]);
      const times = sources.map((g) => db().lastFetched(`gp:${g}`)).filter((t): t is number => t !== undefined);
      if (times.length === 0) throw new GroupUnavailableError('no stored data');
      return { objects: db().loadGroups(sources), fetchedAt: Math.min(...times), stale: results.includes(false) };
    },

    /**
     * F048: refresh every source that is missing or out of date, one after another, so a request
     * finds the data already stored. Failures are reported through onError and tried again next time.
     */
    async warm(): Promise<void> {
      await refreshSatcat();
      for (const g of new Set(Object.values(SATELLITE_GROUPS).flat())) await refreshGroup(g);
    },
  };
}

export type SatelliteService = ReturnType<typeof createSatelliteService>;

export interface WarmTimers {
  setInterval: (callback: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
}

const realTimers: WarmTimers = {
  setInterval: (callback, ms) => setInterval(callback, ms),
  clearInterval: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

/** F048: warm the cache now, then every WARM_INTERVAL_MS, in the background. Returns stop(). */
export function startWarming(service: Pick<SatelliteService, 'warm'>, timers: WarmTimers = realTimers, onError?: (err: unknown) => void) {
  const run = () => {
    service.warm().catch((err: unknown) => onError?.(err)); // e.g. the database cannot be opened
  };
  run();
  const handle = timers.setInterval(run, WARM_INTERVAL_MS);
  (handle as { unref?: () => void } | null)?.unref?.(); // the timer alone never keeps Node running
  return { stop: () => timers.clearInterval(handle) };
}
