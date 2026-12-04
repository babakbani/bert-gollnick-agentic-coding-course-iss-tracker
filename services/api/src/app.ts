import express, { type Express, type Response } from 'express';
import { createCache, UnavailableError, type Cached, type FetchFn } from './cache.ts';
import { ISS_TTL_MS, loadIss } from './iss.ts';
import { loadTle, TLE_TTL_MS } from './tle.ts';
import { ASTROS_TTL_MS, loadAstros } from './astros.ts';

export interface AppDeps {
  fetchFn?: FetchFn;
  now?: () => number;
}

/** Build the Express app without listening, so tests can start it on a random port. */
export function createApp({ fetchFn = fetch, now = Date.now }: AppDeps = {}): Express {
  const app = express();
  const logFailure = (what: string) => (err: unknown) =>
    console.warn(`${what} refresh failed: ${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`);
  const iss = createCache({ load: () => loadIss(fetchFn), ttlMs: ISS_TTL_MS, now, onError: logFailure('ISS position') });
  const tle = createCache({ load: () => loadTle(fetchFn), ttlMs: TLE_TTL_MS, now, onError: logFailure('ISS TLE') });
  const astros = createCache({ load: () => loadAstros(fetchFn), ttlMs: ASTROS_TTL_MS, now, onError: logFailure('People in space list') });

  async function send<T extends object>(res: Response, get: () => Promise<Cached<T>>, what: string) {
    try {
      const { data, fetchedAt, stale } = await get();
      if (stale) console.warn(`${what}: serving stale data from ${new Date(fetchedAt).toISOString()}`);
      res.json({ ...data, stale, fetchedAt: new Date(fetchedAt).toISOString() });
    } catch (err) {
      if (err instanceof UnavailableError) console.warn(`${what} unavailable: ${err.message}`);
      else console.error(err);
      res.status(503).json({ error: `${what} unavailable` });
    }
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/api/iss', (_req, res) => send(res, iss.get, 'ISS position'));
  app.get('/api/iss/tle', (_req, res) => send(res, tle.get, 'ISS TLE'));
  app.get('/api/astros', (_req, res) => send(res, astros.get, 'People in space list'));

  return app;
}
