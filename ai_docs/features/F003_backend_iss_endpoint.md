# F003: Backend ISS endpoint

**Status:** Draft
**Created:** 2026-12-04
**Related specs:** F004, F005, F006

## Goal
The API serves the ISS's current position at `GET /api/iss`, fetched from wheretheiss.at and cached, so the browser never calls a third-party API and the upstream rate limit is respected.

## User story
As the web app, I want one reliable endpoint for the ISS position so that I can poll it every few seconds without knowing about upstream services or their failures.

## Current behaviour
`services/api/src/app.ts` exports `createApp()` with only `GET /api/health`. `services/api/tests/app.test.ts` starts the app on a random port and tests health and a 404. Nothing calls upstream yet.

Verified upstream on 2026-12-04: `https://api.wheretheiss.at/v1/satellites/25544` returns HTTP 200 with JSON fields `latitude`, `longitude`, `altitude` (km), `velocity` (km/h), `visibility` (`"daylight"` or `"eclipsed"`), `timestamp` (Unix seconds), and others. Rate limit: 350 requests per 5 minutes. One request in testing returned an empty body, so failures do happen.

## Requirements
- `GET /api/iss` returns `{ latitude, longitude, altitude, velocity, visibility, timestamp, stale, fetchedAt }`, with `stale: false` for fresh data and `fetchedAt` as an ISO 8601 string.
- Upstream is called at most once per 5 seconds; requests within the TTL get the cached value.
- On upstream failure (network error, non-2xx status, invalid JSON, missing fields) with a cached value: return HTTP 200 with the last good value, `stale: true` and its original `fetchedAt`.
- On upstream failure with no cached value: return HTTP 503 with `{ error: "ISS position unavailable" }`.
- Concurrent requests during a refresh share one upstream call.
- `createApp()` accepts injected dependencies (`fetch` and a clock `now()`), so tests use no network and no real time.

## Acceptance criteria
- [ ] With the stack running, `curl http://localhost:8081/api/iss` returns the live position through nginx.
- [ ] Two requests within 5 s cause one upstream request.
- [ ] A request after 5 s causes a new upstream request.
- [ ] Upstream 500 after a good fetch returns the old data with `stale: true`.
- [ ] Upstream down at startup returns 503.

## Affected files
- `services/api/src/app.ts`: `createApp({ fetchFn, now })`, mount the ISS route.
- `services/api/src/iss.ts` (new): `parseIssResponse(json)` and `createIssCache({ fetchFn, now, ttlMs })`.
- `services/api/tests/iss.test.ts` (new).
- `services/api/tests/fixtures/wheretheiss.json` (new): a saved real response.
- `services/api/tests/app.test.ts`: keep passing with the new `createApp` signature.

## Out of scope
- TLE endpoint (`/api/iss/tle`, part of F007) and astronauts (`/api/astros`, F010).
- Persistent storage of past positions.
- Hosting the API on Vercel (see open questions).

## Tests
- **Level:** unit and integration (HTTP against `createApp` on a random port)
- **Runner and location:** Vitest, `services/api/tests/iss.test.ts`
- **Cases:**
  - [ ] `parseIssResponse(fixture)` returns latitude -0.68865057183764, longitude 96.626317588207, altitude 418.01742960966, velocity 27582.448787559, visibility "daylight", timestamp 1796387446.
  - [ ] `parseIssResponse({})` throws (missing fields).
  - [ ] First `GET /api/iss` calls the fake fetch once and returns `stale: false`.
  - [ ] Second call at now + 4999 ms makes no new upstream call.
  - [ ] Call at now + 5000 ms makes a second upstream call.
  - [ ] Upstream returns 500 after one good fetch: response is 200, `stale: true`, data equals the first fetch, `fetchedAt` unchanged.
  - [ ] Upstream throws (network error) with no cache: response is 503 with the error body.
  - [ ] Two simultaneous requests during a refresh produce one upstream call.
  - [ ] Existing: `/api/health` still returns ok.
- **Red first:** the parse test and the TTL tests.

## Implementation ideas (optional)
Keep the cache as a small closure in `iss.ts` that stores `{ data, fetchedAt }` and an in-flight promise. Node 22's built-in `fetch` is the default `fetchFn`. Use `AbortSignal.timeout(4000)` on the upstream call.

## Open questions and dependencies
- Production on Vercel serves only `apps/web`, so `/api/iss` will not exist there. Decide later: host `services/api` on a Docker host and rewrite `/api` to it, or port the route to a Vercel function.
