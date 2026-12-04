# F006: Resilience notice

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F003, F004, F005

## Goal
When live data is missing or out of date, the user sees a clear notice instead of a frozen or empty view, and the notice disappears by itself once data is back.

## User story
As a visitor, I want to know when the position shown is not live so that I do not trust out-of-date data.

## Current behaviour
`apps/web/src/main.ts` sets `#status` to "api offline" if `/api/health` fails once at load. Nothing else reacts to failures. On Vercel production there is no API, so this state is permanent there today.

## Requirements
- A notice banner appears when `/api/iss` fails (network error, HTTP 503) or returns `stale: true`.
- Two messages: failure, "Live ISS data is unavailable. Retrying..."; stale, "Showing the last known position from HH:MM:SS."
- The globe and the last known marker stay visible; the scene is never empty.
- The notice hides on the next fresh (`stale: false`) response.
- The notice is announced to screen readers (`role="status"`, `aria-live="polite"`).
- The state logic is a pure function so it can be tested without the DOM.

## Acceptance criteria
- [ ] Stopping the `api` container shows the failure notice within 10 s.
- [ ] Starting it again hides the notice within 10 s.
- [x] A stale response shows the stale message with the time from `fetchedAt`.
- [ ] The globe stays rendered during failures.

## Affected files
- `apps/web/src/data/connectionState.ts` (new): `nextState(prev, event)` returning `{ kind: "ok" | "stale" | "down", since }`.
- `apps/web/src/data/connectionState.test.ts` (new).
- `apps/web/src/ui/notice.ts` (new): renders the banner from the state.
- `apps/web/index.html`, `apps/web/src/style.css`: banner element and style.
- `apps/web/src/main.ts`: feed poll results into the state.

## Out of scope
- Retry back-off (polling stays at 5 s).
- Offline caching with a service worker.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/data/connectionState.test.ts`
- **Cases:**
  - [x] From `ok`, an HTTP 503 event gives `down`.
  - [x] From `ok`, a network error event gives `down`.
  - [x] From `down`, a fresh response gives `ok` (notice hidden).
  - [x] A response with `stale: true` gives `stale` carrying its `fetchedAt`.
  - [x] From `stale`, a fresh response gives `ok`.
  - [x] `noticeText({kind:"down"})` is the failure message; `noticeText({kind:"ok"})` is `null`.
- **Red first:** all state transition tests.
- **Visual check:** stop and start the `api` container with `docker compose stop api` / `start api`.

## Implementation ideas (optional)
Replace the one-off health check in `main.ts` with this state. The `#status` span can show the same state in short form.

## Open questions and dependencies
- Depends on F003 (stale flag and 503) and F004 (polling client).

## Implementation notes
- The header status pill shows the same state (live, stale, offline).
- Visual check: `docker compose stop api` shows the failure notice, `docker compose start api` hides it.
