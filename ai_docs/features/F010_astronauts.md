# F010: Astronauts (bonus)

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F003, F006

## Goal
A collapsible panel lists the people currently in space, so visitors see who is on board the ISS.

## User story
As a visitor, I want to see who is in space right now so that the station feels like a place with people on it.

## Current behaviour
Nothing shows crew data. The API has no `/api/astros` route.

Verified upstream on 2026-12-04: `http://api.open-notify.org/astros.json` responds (HTTP only, no HTTPS) with `{ people: [{ craft, name }], number, message }`. **The list looks out of date**: it names a 2024 crew (for example Kononenko, Chub, Epps), so the data may not be current.

## Requirements
- API: `GET /api/astros` fetches Open Notify through the backend, caches for 1 hour, same stale and 503 rules as F003. The browser never calls Open Notify (it is HTTP only, which an HTTPS page would block).
- Response: `{ people: [{ name, craft }], number, fetchedAt, stale }`.
- Web: a collapsed-by-default panel titled "People in space (N)", grouping names by craft, ISS first.
- The panel shows a note that the source may lag behind real crew changes.
- If the endpoint fails, the panel shows "Crew list unavailable" and the rest of the app is unaffected.

## Acceptance criteria
- [x] `curl http://localhost:8081/api/astros` returns the list.
- [ ] The panel opens and closes with a click and with Enter or Space.
- [x] Names are grouped by craft, ISS first.
- [x] The browser's network tab shows no request to `open-notify.org`.

## Affected files
- `services/api/src/astros.ts` (new), `services/api/tests/astros.test.ts` (new), `services/api/tests/fixtures/astros.json` (new).
- `services/api/src/app.ts`: mount `/api/astros`.
- `apps/web/src/ui/astronautsPanel.ts` (new) and `apps/web/src/ui/groupByCraft.ts` (new, pure) with `groupByCraft.test.ts`.
- `apps/web/index.html`, `apps/web/src/style.css`: panel.

## Out of scope
- Astronaut photos, biographies or links.
- Switching to a different, more current data source (see open questions).

## Tests
- **Level:** unit and integration
- **Runner and location:** Vitest, `services/api/tests/astros.test.ts` and `apps/web/src/ui/groupByCraft.test.ts`
- **Cases:**
  - [x] `parseAstros(fixture)` returns the fixture's people and number.
  - [x] `parseAstros({ people: "x" })` throws.
  - [x] A second request within 1 hour makes no upstream call.
  - [x] Upstream failure with a cached value returns `stale: true`; with none returns 503.
  - [x] `groupByCraft` of a mixed list returns ISS first, then other craft alphabetically, names in input order.
  - [x] No file under `apps/web/src/` contains the string `open-notify.org` (a test that reads the source folder).
- **Red first:** the parse, cache and grouping tests.
- **Visual check:** panel open and closed.

## Implementation ideas (optional)
Reuse the cache helper from F003 (generalise it with a TTL parameter). Use a native `<details>`/`<summary>` element for free keyboard support.

## Open questions and dependencies
- The upstream list appears stale. Accept with the visible note, or look for another source later?
- Depends on F003's cache pattern.

## Implementation notes
- The crew list from Open Notify is out of date (a 2024 crew); the panel says so.
- Visual check: panel open and closed with mouse and keyboard.
