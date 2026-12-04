# F015: Space debris layer

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F007, F011, F014, F016, F017

## Goal
A **Debris** toolbar button shows the roughly 2,700 tracked pieces from the Fengyun-1C, Cosmos 2251, Iridium 33 and Cosmos 1408 debris clouds as moving dots around the globe, so users can see how crowded low Earth orbit has become.

## User story
As a visitor, I want to switch on a layer of space debris so that I can see the debris clouds left by past collisions and anti-satellite tests.

## Current behaviour
The toolbar (`apps/web/src/ui/toolbar.ts`, state in `apps/web/src/layers.ts`) has five toggles: ISS, Astronauts, Orbit, Day/night, Spacewalk. `apps/web/src/orbit/propagate.ts` propagates one TLE with `satellite.js`. `apps/web/src/scene/markerPosition.ts` exaggerates altitude 5x for the ISS (418 km becomes radius 1.328). Nothing draws other objects.

## Requirements
- A new layer key `debris`, label "Debris", **off by default** (so the app stays light until asked), saved with the other layers.
- When first turned on, the app loads `GET /api/satellites?group=debris` (F014) once, then refreshes every 2 hours while the layer is on.
- All pieces are drawn as one `THREE.Points` object (one draw call) in a debris colour token (a muted red), 2 to 3 px dots that stay visible when zoomed out.
- **Positions are recalculated once per second** in a Web Worker (`satellite.js` SGP4), never every frame; the main thread only copies the result into the points buffer. Objects whose propagation fails (decayed or bad TLE) are hidden, not drawn at the origin.
- **Display altitude:** a pure `displayRadius(altKm)` shared with F016: the same 5x exaggeration as the ISS up to 2,000 km, then smoothly compressed above that so medium and high orbits stay on screen (GPS at 20,200 km and geostationary at 35,786 km both within radius 8). The ISS marker keeps its current position.
- If the request fails, the button shows its error state (tooltip "Debris data unavailable") and turning it off and on retries.
- Turning the layer off stops the worker's updates.

## Acceptance criteria
- [ ] Clicking Debris shows about 2,700 moving dots, mostly in low orbit around the globe.
- [ ] The dots move (compare two moments a few seconds apart).
- [ ] The frame rate with the layer on stays smooth on a laptop (no visible stutter while orbiting the camera).
- [ ] Clicking Debris again hides all dots; the choice survives a reload.
- [ ] With the API stopped, turning Debris on shows the unavailable state and the rest of the app keeps working.

## Affected files
- `apps/web/src/orbit/displayRadius.ts` (new) and `displayRadius.test.ts` (new): pure altitude mapping.
- `apps/web/src/orbit/batch.ts` (new) and `batch.test.ts` (new): pure `propagateBatch(records, date)` returning a `Float32Array` of scene positions plus a visibility mask.
- `apps/web/src/orbit/satWorker.ts` (new): thin Web Worker wrapper around `propagateBatch`.
- `apps/web/src/scene/objectPoints.ts` (new): `THREE.Points` layer with an in-place position update (reused by F016).
- `apps/web/src/data/satellitesClient.ts` (new): fetch and validate `/api/satellites` responses.
- `apps/web/src/layers.ts`, `apps/web/src/layers.test.ts`: `debris` key, default off.
- `apps/web/src/main.ts`: wire the layer, worker and points.
- `apps/web/src/style.css`: `--debris` colour token (for the toolbar and the F017 card).

## Out of scope
- Satellites (F016) and hover cards (F017).
- Collision warnings or conjunction analysis.
- Debris not in CelesTrak's public groups.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/orbit/*.test.ts`, `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] `displayRadius(0)` is 1; `displayRadius(418.01742960966)` is 1.328 (within 0.001, same as the ISS marker today).
  - [x] `displayRadius` is continuous at 2,000 km (values at 1,999.9 and 2,000.1 differ by under 0.001) and strictly increasing from 0 to 40,000 km.
  - [x] `displayRadius(20200)` and `displayRadius(35786)` are both below 8.
  - [x] `propagateBatch` of the ISS fixture TLE at Unix time 1796387446 places it within 0.01 of `latLonToVector3(-0.68865, 96.62632, 418.0)` mapped through `displayRadius` (same reference as F007).
  - [x] `propagateBatch` with one valid and one broken TLE returns 2 slots, the broken one marked hidden, without throwing.
  - [x] `propagateBatch` of 2,700 copies of the ISS TLE finishes in under 500 ms in Node (a guard against accidental per-object slowness, not a benchmark).
  - [x] `DEFAULT_LAYERS.debris` is `false`; toggling it on and saving round-trips.
  - [x] `parseSatellitesResponse` rejects a body without an `objects` array.
- **Red first:** `displayRadius`, then `propagateBatch`, then the layer and client tests.
- **Visual checks:** dots visible and moving, smooth frame rate, toggle.

## Implementation ideas (optional)
Create `satrec`s once per download in the worker and keep them; post only the `Float32Array` back (transfer it, no copy). Use `PointsMaterial({ sizeAttenuation: false })` so dots keep a fixed pixel size. Vite already builds workers as ES modules (`worker: { format: 'es' }`).

## Open questions and dependencies
- Depends on F014.
- Decided 2026-12-04: off by default. Exaggerated altitude is fine, as long as relative altitudes stay real: one `displayRadius` for every object, the ISS marker included, so the ISS (about 420 km) is drawn below the debris clouds (mostly 750 to 900 km).

## Implementation notes
- One altitude scale for everything: `apps/web/src/orbit/displayRadius.ts` (5x up to 2,000 km, logarithmic above), so the ISS really sits below the Fengyun-1C cloud.
- Bulk SGP4 in `apps/web/src/orbit/batch.ts`, run once per second in a Web Worker (`orbit/satWorker.ts`); dots in `scene/objectPoints.ts` (one draw call); layer glue in `data/objectLayer.ts`.
- Test case "broken TLE": the broken record is left out of the drawn set (count 1, `indices` maps back to the input) instead of taking a hidden slot. Same intent, simpler buffers.
- Visual checks still needed: the debris cloud appears when Debris is turned on, moves smoothly, and a failed load turns the button's square red with a tooltip.
