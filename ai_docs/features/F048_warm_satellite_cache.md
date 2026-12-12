# F048: Warm the satellite and debris cache in the background

**Status:** Implemented (2026-12-12)
**Created:** 2026-12-12
**Related specs:** F014 (satellite catalogue API), F015 (Debris layer), F016 (Satellites layer), F020 (debris size), F026 (satellite card details)

## Goal
Turning on Debris or Satellites shows the dots straight away, even right after a fresh `docker compose up --build` and every 2 hours after that, because the API downloads the data from CelesTrak in the background before anyone asks for it.

## User story
As a visitor turning on Debris or Satellites, I want the dots to appear at once so that the app feels fast and I do not wonder whether it is broken.

## Current behaviour
`services/api/src/satellites.ts` refreshes lazily: `createSatelliteService().get(group)` downloads a group (and the 7 MB `satcat.csv`) only when a request for that group arrives and the stored copy is missing or older than its time to live (`GP_TTL_MS`, 2 hours; `SATCAT_TTL_MS`, 24 hours). The request waits for the download.
- On a new machine or a fresh Docker volume, the first click on Debris or Satellites waits several seconds (the README says "a few seconds").
- After that the data comes from SQLite on the `iss-tracker-sat-data` volume, which is fast.
- Once a copy is older than 2 hours, the next request waits for a new download again.

## Requirements
- When the API starts (`services/api/src/index.ts`), it begins downloading, in the background, every source that is missing or out of date: `satcat` and every CelesTrak group in `SATELLITE_GROUPS` (`visual`, `gps-ops`, `oneweb`, `starlink`, `active` and the four debris groups). Start-up and `/api/health` do not wait for it.
- After start-up, the API checks every 5 minutes and refreshes each source as soon as its stored copy reaches its time to live (2 hours for groups, 24 hours for `satcat`). So a request normally finds a copy younger than the time to live and does not wait.
- CelesTrak's rule stays: no source is downloaded more than once per 2 hours. The warm-up uses the same `lastFetched` check as requests, so a restart with fresh data in SQLite downloads nothing.
- A warm-up and a request for the same source share one download (the existing `inFlight` map), never two.
- A failed background download is logged once (through `onError`), keeps the stored copy, and is tried again at the next 5-minute check. It never crashes the API.
- Sources are downloaded one after another, not all at once, to be gentle on CelesTrak.
- The request path (`GET /api/satellites`) keeps its current behaviour, including `stale: true` and HTTP 503.
- Tests and `createApp` do not start the background work by themselves. Only `index.ts` starts it, so existing tests keep their exact upstream call counts.

## Acceptance criteria
- [x] On an empty database, starting the warmer downloads `satcat.csv` and all 9 CelesTrak groups once, without any request.
- [x] With all sources fresh in SQLite, starting the warmer downloads nothing.
- [x] A group whose copy is 2 hours old is downloaded again at the next 5-minute check, without any request.
- [x] A group is never downloaded twice within 2 hours, whether by the warmer, a request, or both together.
- [x] A failed download leaves the stored copy in place, is reported through `onError`, and is tried again at the next check.
- [x] Stopping the warmer (`stop()`) cancels the timer, so tests and shutdown leave no open handles.
- [ ] After a fresh `docker compose up --build`, waiting about a minute and then turning on Debris shows the dots at once (manual check).
  Checked with the existing volume on 2026-12-12: the API started at 12:48:08 and downloaded the four out-of-date groups (`visual`, `gps-ops`, `oneweb`, `starlink`) by 12:48:19 without any request, skipped `debris` and `active` (under 2 hours old), and every group then answered in 3 to 135 ms. Still open: the same check on a brand new volume, for example on another machine.
- [x] All existing tests in `services/api/tests/satellites.test.ts` pass unchanged.

## Affected files
- `services/api/src/satellites.ts`: a `warm()` method on the service that refreshes every source in turn, and a `startWarming({ intervalMs, setInterval, clearInterval })` helper (timers injectable for tests) that runs `warm()` once at start and then every 5 minutes, returning `{ stop }`.
- `services/api/src/app.ts`: expose the satellite service (or a `startWarming` function) to `index.ts`, without starting anything in `createApp`.
- `services/api/src/index.ts`: start the warmer after `listen`.
- `services/api/tests/satellites.test.ts`: the new tests below.
- `README.md`: the "First start" and SQLite drawback notes ("The first request after it expires waits a few seconds") updated.

## Out of scope
- Any change in the browser (no prefetching in `apps/web`). Phones and desktops both benefit from the server change.
- Serving a stored copy immediately while a refresh runs (stale-while-revalidate on the request path).
- Making the list of warmed groups configurable.
- A progress indicator in the web app while the very first download runs.
- Vercel: there is no API there, so nothing changes.

## Tests
- **Level:** unit and integration (service with an in-memory SQLite database and a fake fetch).
- **Runner and location:** Vitest, `services/api/tests/satellites.test.ts`, using `fakeFetch`, `fakeClock` and `openSatDb(':memory:')` from `tests/helpers.ts`, and fake `setInterval`/`clearInterval` passed into `startWarming`.
- **Cases:**
  - [x] `warm()` on an empty database calls fetch exactly 10 times: `SATCAT_URL` once and `gpUrl(g)` once for each of `visual`, `gps-ops`, `oneweb`, `starlink`, `active`, `fengyun-1c-debris`, `cosmos-2251-debris`, `iridium-33-debris`, `cosmos-1408-debris`.
  - [x] After `warm()`, `GET /api/satellites?group=debris` returns 3 objects (from `debris-sample.tle`) and makes no further upstream call.
  - [x] `warm()` again 1 hour later (fake clock) makes 0 calls; at 2 hours it makes 9 calls (the groups) and not `satcat`; at 24 hours it includes `satcat` (10 calls).
  - [x] Downloads run one after another: with each fake reply delayed 10 ms, at most 1 fetch is in flight at any time.
  - [x] A request for `debris` made while `warm()` is downloading `iridium-33-debris` does not cause a second fetch of that URL (fetch count for it is 1).
  - [x] When fetch fails for `starlink`, `warm()` still downloads the other 9 sources, `onError` is called once, and the stored `starlink` copy (if any) is unchanged; the next `warm()` tries `starlink` again.
  - [x] `startWarming` calls `warm()` once immediately and registers one interval of 300000 ms; calling the registered callback runs `warm()` again; `stop()` calls `clearInterval` with that handle.
- **Red first:** the first, third and last cases above fail before `warm()` and `startWarming` exist.

## Implementation ideas (optional)
- `warm()` can reuse the private `refresh(source, ttl, load)` helper: build the list of sources (`satcat` plus every unique group in `SATELLITE_GROUPS`) and `await` each in a `for` loop.
- Keep the timers injectable (`setInterval`, `clearInterval` parameters with the global functions as defaults), like `fetchFn` and `now`, so the tests need no real waiting.
- Call `.unref()` on the real interval handle if available, so the timer alone never keeps Node running.

## Open questions and dependencies
- Decided 2026-12-12: warm all 9 groups (about 10 MB every 2 hours while the API runs, within CelesTrak's limits), so switching to any satellite group is instant too.
