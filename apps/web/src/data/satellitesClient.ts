import { fetchJson, type FetchFn } from './issClient';

export interface SpaceObject {
  noradId: number;
  name: string;
  line1: string;
  line2: string;
  objectId: string | null;
  type: string | null;
  owner: string | null;
  launchDate: string | null;
  opsStatus: string | null;
  apogeeKm: number | null;
  perigeeKm: number | null;
  inclinationDeg: number | null;
  rcsM2?: number | null; // radar cross section in m² (F020)
  periodMin?: number | null; // minutes per orbit (F026)
}

export interface SatellitesResponse {
  group: string;
  count: number;
  fetchedAt: string;
  stale: boolean;
  objects: SpaceObject[];
}

export function parseSatellitesResponse(json: unknown): SatellitesResponse {
  const o = json as Partial<SatellitesResponse> | null;
  if (!o || !Array.isArray(o.objects)) throw new Error('satellites response has no objects array');
  const objects = o.objects.filter(
    (x): x is SpaceObject => typeof x?.line1 === 'string' && typeof x?.line2 === 'string' && typeof x?.name === 'string',
  );
  return { group: String(o.group), count: objects.length, fetchedAt: String(o.fetchedAt), stale: Boolean(o.stale), objects };
}

export async function fetchSatellites(group: string, fetchFn: FetchFn): Promise<SatellitesResponse> {
  return parseSatellitesResponse(await fetchJson<unknown>(`/api/satellites?group=${encodeURIComponent(group)}`, fetchFn));
}
