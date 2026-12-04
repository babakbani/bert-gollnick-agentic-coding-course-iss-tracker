# F004: Live ISS marker

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F002, F003, F006, F008

## Goal
An ISS icon sits on the globe at the station's live position, refreshed every 5 seconds and gliding smoothly between updates, so the user sees the station actually moving.

## User story
As a visitor, I want to see where the ISS is right now and watch it move so that the tracker feels live.

## Current behaviour
`apps/web/src/main.ts` calls `/api/health` once and shows "api ok" or "api offline" in `#status`. There is no polling, no data client and no marker. `apps/web/src/geo.ts` provides `latLonToVector3()`.

## Requirements
- A data client polls `GET /api/iss` every 5 seconds (one request in flight at a time; no overlapping polls).
- The marker is a sprite (ISS icon from `apps/web/public/`) placed at `latLonToVector3(lat, lon, altitude, R)`.
- Between two fixes the marker eases from the previous position to the new one over the poll interval, so it never jumps.
- Interpolation happens in lat/lon, taking the short way across the 180 degree meridian (lon 179 to -179 moves 2 degrees, not 358).
- Polling stops when the page is hidden (`document.hidden`) and resumes when visible.
- Altitude is exaggerated by a constant factor so the marker is visibly above the surface (real 420 km is only 6.6 percent of R).

## Acceptance criteria
- [ ] The marker appears within 5 seconds of page load.
- [ ] The marker visibly moves within 10 seconds (cookbook section 8).
- [x] Polling is every 5 s; no two requests overlap.
- [x] The marker position for a fixture equals `geo.ts` output for that fixture.
- [x] Crossing the date line does not send the marker round the globe.

## Affected files
- `apps/web/src/data/issClient.ts` (new): `fetchIss(fetchFn)` and `startPolling({ intervalMs, fetchFn, onData, onError })`, returns `stop()`.
- `apps/web/src/data/issClient.test.ts` (new).
- `apps/web/src/interpolate.ts` (new): pure `lerpLatLon(a, b, t)` and `easeInOut(t)`.
- `apps/web/src/interpolate.test.ts` (new).
- `apps/web/src/scene/issMarker.ts` (new): creates the sprite and `setPosition(vec3)`.
- `apps/web/src/main.ts`: wire polling to the marker.
- `apps/web/public/icons/iss.png` (new asset).

## Out of scope
- Info panel (F005), error notice (F006), trails and orbits (F007), follow camera (F008).
- Orbit propagation from the TLE (F007 may later replace easing).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/data/issClient.test.ts` and `apps/web/src/interpolate.test.ts`
- **Cases:**
  - [x] With fake timers, `startPolling({ intervalMs: 5000 })` calls fetch at 0 s, 5 s and 10 s (3 calls after advancing 10 000 ms).
  - [x] A slow fetch (resolves after 7 s) does not start a second fetch until it finishes.
  - [x] `stop()` prevents further calls.
  - [x] `onData` receives the parsed position from a fixture response.
  - [x] A rejected fetch calls `onError` and polling continues.
  - [x] `lerpLatLon({lat:0,lon:0}, {lat:10,lon:20}, 0.5)` is `{lat:5, lon:10}`.
  - [x] `lerpLatLon({lat:0,lon:179}, {lat:0,lon:-179}, 0.5)` has lon 180 or -180 (short way).
  - [x] `easeInOut(0)` is 0, `easeInOut(1)` is 1, `easeInOut(0.5)` is 0.5.
  - [x] Marker position for the F003 fixture (lat -0.68865, lon 96.62632, alt 418.017, R 1, no exaggeration) is (-0.1230, -0.0128, -1.0584) to 4 decimals.
- **Red first:** the polling tests and `lerpLatLon` tests.
- **Visual check:** marker moves smoothly in the browser.

## Implementation ideas (optional)
Keep the previous and next fixes plus the time the next one arrived; each frame compute `t = (now - arrived) / intervalMs`, clamp to 0..1, ease, then convert with `geo.ts`.

## Open questions and dependencies
- Depends on F003 (`/api/iss`).
- Altitude exaggeration factor: suggest 5x so the marker floats clearly above the globe. Agree?
- ISS icon source and licence (suggest a simple self-made PNG or SVG to avoid licensing).

## Implementation notes
- Altitude exaggeration: 5x (`MARKER_DEFAULTS` in `apps/web/src/scene/markerPosition.ts`). Icon: self-made `apps/web/public/icons/iss.svg`.
- The marker glides over the measured time between fixes (upstream can be slower than 5 s). When data is stale or down, it follows the TLE prediction (`propagateAt`), so it keeps moving.
- Polling pauses while the tab is hidden.
- Visual checks: marker appears and visibly moves.
