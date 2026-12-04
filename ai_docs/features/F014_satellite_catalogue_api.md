# F014: Satellite catalogue API with SQLite cache

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F003, F007, F015, F016, F017

## Goal
The API downloads orbit data and catalogue details for satellite and debris groups from CelesTrak, keeps them in a local SQLite database, and serves them on `GET /api/satellites`. The browser gets everything it needs to draw and identify thousands of objects, and the app keeps working when CelesTrak is slow or down, even after a restart.

## User story
As the web app, I want one endpoint that returns the orbits and identities of a chosen group of objects so that I can draw them and label them on hover without calling CelesTrak myself.

## Current behaviour
`services/api/src/app.ts` serves `/api/iss`, `/api/iss/tle` and `/api/astros` through the in-memory cache in `services/api/src/cache.ts` (TTL, stale fallback, one shared upstream call). `services/api/src/tle.ts` parses three-line TLE text. Nothing is stored on disk; a restart loses every cached value. `docker-compose.yml` has no volume for the `api` service.

Verified upstream on 2026-12-04:
- Orbit data (GP) by group, e.g. `https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle`. Group sizes: `visual` 155, `gps-ops` 32, `active` 15,801, `fengyun-1c-debris` 1,991, `cosmos-2251-debris` 583, `iridium-33-debris` 108, `cosmos-1408-debris` 2.
- Catalogue (SATCAT): `https://celestrak.org/pub/satcat.csv`, 6.8 MB, 71,518 rows, columns `OBJECT_NAME, OBJECT_ID, NORAD_CAT_ID, OBJECT_TYPE, OPS_STATUS_CODE, OWNER, LAUNCH_DATE, LAUNCH_SITE, DECAY_DATE, PERIOD, INCLINATION, APOGEE, PERIGEE, RCS, DATA_STATUS_CODE, ORBIT_CENTER, ORBIT_TYPE`.
- Node 22.23 (host and `node:22-alpine`) has `node:sqlite` built in. It works without flags and prints an "experimental" warning.

## Requirements
- **Groups served** (a fixed allow-list; anything else returns HTTP 400):
  - `brightest` (CelesTrak `visual`), `gps` (`gps-ops`), `oneweb` (`oneweb`), `starlink` (`starlink`), `active` (`active`);
  - `debris`: the union of `fengyun-1c-debris`, `cosmos-2251-debris`, `iridium-33-debris` and `cosmos-1408-debris`.
- `GET /api/satellites?group=<name>` returns `{ group, count, fetchedAt, stale, objects: [...] }`. Each object: `noradId`, `name`, `line1`, `line2`, and from SATCAT when known: `objectId`, `type` (`PAY`, `R/B`, `DEB`, `UNK`), `owner` (e.g. `US`, `PRC`, `CIS`, `UK`), `launchDate`, `opsStatus`, `apogeeKm`, `perigeeKm`, `inclinationDeg`. Missing SATCAT fields are `null`.
- **CelesTrak's usage rules:** each GP group is downloaded at most once every 2 hours; SATCAT at most once a day. Downloads are lazy (on the first request after the data expires), never on a timer.
- **Storage:** SQLite file at `SAT_DB_PATH` (default `/data/satellites.db`) on a new `sat-data` Docker volume. Tables: `gp` (one row per object and group, with TLE lines), `satcat`, and `fetch_log` (source and time of the last successful download).
- **Resilience (same rules as F003):** if a refresh fails, serve the last stored data with `stale: true`; if nothing is stored, return HTTP 503 `{ error: "Satellite data unavailable" }`. Stored data survives an API restart.
- A refresh replaces a group's rows in one transaction, so a failed download never leaves a half-written group.
- `createApp()` gets the database as a dependency (`db`), so tests use an in-memory database (`:memory:`), a fake fetch and a fake clock.
- nginx compresses JSON responses (`gzip on` for `application/json`); `active` is several megabytes uncompressed.

## Acceptance criteria
- [ ] `curl "http://localhost:8081/api/satellites?group=debris"` returns about 2,700 objects with names, TLE lines and SATCAT details.
- [ ] A second request within 2 hours makes no request to CelesTrak (visible in `docker compose logs api`).
- [ ] After `docker compose restart api` with the network cut, the same request still returns the stored data with `stale: true`.
- [ ] `group=nonsense` returns 400.
- [ ] The response is gzip-compressed through nginx.

## Affected files
- `services/api/src/satDb.ts` (new): open the database, create tables, `saveGroup()`, `loadGroup()`, `saveSatcat()`, `lastFetched()`.
- `services/api/src/satellites.ts` (new): group allow-list, `parseTleGroup(text)`, `parseSatcatCsv(text)`, refresh logic.
- `services/api/src/app.ts`: `createApp({ fetchFn, now, db })`, mount `/api/satellites`.
- `services/api/tests/satellites.test.ts` (new), `services/api/tests/fixtures/debris-sample.tle` and `satcat-sample.csv` (new, a few real rows each).
- `services/api/tests/helpers.ts`: pass an in-memory database.
- `docker-compose.yml`: `sat-data` volume on `/data`, `SAT_DB_PATH`.
- `services/api/Dockerfile`: create `/data` owned by the `node` user.
- `apps/web/nginx.conf`: gzip for JSON.
- `.env.example`: document `SAT_DB_PATH`.

## Out of scope
- Drawing the objects (F015, F016) and hover cards (F017).
- Space-Track.org and the full 30,000+ object catalogue (needs an account).
- Search, filtering by country, or history of past positions.

## Tests
- **Level:** unit and integration
- **Runner and location:** Vitest, `services/api/tests/satellites.test.ts`
- **Cases:**
  - [x] `parseTleGroup` of a 3-object fixture returns 3 records with the right names and NORAD IDs (taken from line 1, columns 3 to 7).
  - [x] `parseTleGroup` skips a broken record (missing line 2) and keeps the rest.
  - [x] `parseSatcatCsv` of the fixture returns `STARLINK-1008` with `type: "PAY"`, `owner: "US"`, `launchDate: "2019-11-11"`, `opsStatus: "P"`, `apogeeKm: 356`, `perigeeKm: 350`, `inclinationDeg: 53.14`.
  - [x] `parseSatcatCsv` handles quoted fields containing commas.
  - [x] `GET /api/satellites?group=debris` downloads the four debris groups and SATCAT once, and returns the merged objects with SATCAT fields joined by NORAD ID.
  - [x] A second request at now + 2 h minus 1 ms makes no upstream call; at now + 2 h it refreshes GP but not SATCAT (SATCAT is 24 h).
  - [x] Upstream failure after a good download returns the stored data with `stale: true`.
  - [x] A new `createApp` on the same database (a restart) serves stored data with no upstream call while it is fresh.
  - [x] Upstream down and an empty database returns 503.
  - [x] `group=nonsense` returns 400 and makes no upstream call.
  - [x] An object missing from SATCAT is returned with `type: null` rather than dropped.
- **Red first:** the two parsers, then the endpoint tests.

## Implementation ideas (optional)
Use `node:sqlite` (`DatabaseSync`), no new package. Reuse `fetchText` from `services/api/src/cache.ts` with a longer timeout (SATCAT is 6.8 MB). Keep `parseSatcatCsv` small: a split that respects double quotes is enough for this file. Silence or note the experimental warning in the README.

## Open questions and dependencies
- Decided 2026-12-04: use the built-in `node:sqlite` (experimental in Node 22, prints a warning).
- Starlink and OneWeb are CelesTrak groups too; confirm their sizes when implementing (Starlink is most of `active`).

## Implementation notes
- Storage: `services/api/src/satDb.ts` (built-in `node:sqlite`, tables `gp`, `satcat`, `fetch_log`; each save is one transaction). Parsing and refresh rules: `services/api/src/satellites.ts`. Route in `services/api/src/app.ts`.
- Docker: named volume `sat-data` on `/data`; `SAT_DB_PATH` documented in `.env.example`; nginx gzips JSON (debris: 2,684 objects, about 237 KB over the wire).
- Live check on 2026-12-04: debris 2,684 objects, brightest 155, GPS 32; a repeat request and a request after `docker compose restart api` were served from SQLite in about 50 ms.
- Node prints an ExperimentalWarning for `node:sqlite`; harmless.
