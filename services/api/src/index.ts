import { createApp } from './app.ts';
import { openSatDb, type SatDb } from './satDb.ts';
import { createSatelliteService, startWarming } from './satellites.ts';

const port = Number(process.env.PORT) || 8000;
const describe = (err: unknown) => (err instanceof Error ? `${err.name}: ${err.message}` : String(err));

// One satellite service for requests and the background warmer (F048), so they share downloads.
let satDb: SatDb | undefined;
const satellites = createSatelliteService({
  db: () => (satDb ??= openSatDb(process.env.SAT_DB_PATH ?? '/data/satellites.db')),
  fetchFn: fetch,
  now: Date.now,
  onError: (err) => console.warn(`Satellite data refresh failed: ${describe(err)}`),
});

createApp({ satellites }).listen(port, '0.0.0.0', () => {
  console.log(`ISS tracker API on http://localhost:${port}`);
  startWarming(satellites, undefined, (err) => console.warn(`Satellite cache warming failed: ${describe(err)}`));
});
