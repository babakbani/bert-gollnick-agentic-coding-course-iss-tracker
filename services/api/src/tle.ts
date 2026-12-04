import { fetchText, type FetchFn } from './cache.ts';

export const TLE_URL = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle';
export const TLE_TTL_MS = 2 * 60 * 60 * 1000;

export interface Tle {
  name: string;
  line1: string;
  line2: string;
}

export function parseTle(text: string): Tle {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const i = lines.findIndex((l) => l.startsWith('1 '));
  const line1 = lines[i];
  const line2 = lines[i + 1];
  if (i < 0 || !line1 || !line2 || !line2.startsWith('2 ') || line1.length < 60 || line2.length < 60) {
    throw new Error('not a valid TLE');
  }
  return { name: i > 0 ? lines[i - 1]! : 'ISS', line1, line2 };
}

export async function loadTle(fetchFn: FetchFn): Promise<Tle> {
  return parseTle(await fetchText(fetchFn, TLE_URL));
}
