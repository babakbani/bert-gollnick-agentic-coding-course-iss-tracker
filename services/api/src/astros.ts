import { fetchText, type FetchFn } from './cache.ts';

// HTTP only upstream: it must be fetched here, never from the browser (mixed content).
export const ASTROS_URL = 'http://api.open-notify.org/astros.json';
export const ASTROS_TTL_MS = 60 * 60 * 1000;

export interface Astros {
  number: number;
  people: { name: string; craft: string }[];
}

export function parseAstros(json: unknown): Astros {
  const o = json as Record<string, unknown> | null;
  if (!o || !Array.isArray(o.people)) throw new Error('astros: people is not a list');
  const people = o.people.map((p) => {
    const q = p as Record<string, unknown>;
    if (typeof q.name !== 'string' || typeof q.craft !== 'string') throw new Error('astros: bad person');
    return { name: q.name, craft: q.craft };
  });
  return { number: typeof o.number === 'number' ? o.number : people.length, people };
}

export async function loadAstros(fetchFn: FetchFn): Promise<Astros> {
  return parseAstros(JSON.parse(await fetchText(fetchFn, ASTROS_URL)));
}
