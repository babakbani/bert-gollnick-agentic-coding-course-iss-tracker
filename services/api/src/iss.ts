import { fetchText, type FetchFn } from './cache.ts';

export const ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544';
export const ISS_TTL_MS = 5_000;
// wheretheiss.at often takes 6 to 10 s to answer (measured 2026-12-04), so allow 15 s.
export const ISS_TIMEOUT_MS = 15_000;

export interface IssPosition {
  latitude: number;
  longitude: number;
  altitude: number; // km
  velocity: number; // km/h
  visibility: string; // "daylight" | "eclipsed"
  timestamp: number; // Unix seconds
}

const NUMBER_FIELDS = ['latitude', 'longitude', 'altitude', 'velocity', 'timestamp'] as const;

export function parseIssResponse(json: unknown): IssPosition {
  if (typeof json !== 'object' || json === null) throw new Error('ISS response is not an object');
  const o = json as Record<string, unknown>;
  for (const f of NUMBER_FIELDS) {
    if (typeof o[f] !== 'number' || !Number.isFinite(o[f])) throw new Error(`ISS field ${f} is invalid`);
  }
  if (typeof o.visibility !== 'string') throw new Error('ISS field visibility is invalid');
  return {
    latitude: o.latitude as number,
    longitude: o.longitude as number,
    altitude: o.altitude as number,
    velocity: o.velocity as number,
    visibility: o.visibility,
    timestamp: o.timestamp as number,
  };
}

export async function loadIss(fetchFn: FetchFn): Promise<IssPosition> {
  let text: string;
  try {
    text = await fetchText(fetchFn, ISS_URL, ISS_TIMEOUT_MS);
  } catch (err) {
    // A network-level failure (fetch throws TypeError) gets one retry; HTTP errors do not.
    if (!(err instanceof TypeError)) throw err;
    text = await fetchText(fetchFn, ISS_URL, ISS_TIMEOUT_MS);
  }
  return parseIssResponse(JSON.parse(text));
}
