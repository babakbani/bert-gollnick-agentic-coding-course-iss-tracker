# F021: Altitude rings at the globe's edge

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F004, F015, F016, F017, F019

## Goal
When the user rotates the globe to look along its edge, labelled altitude rings show how high the ISS, the debris clouds and the satellites are, so the altitude differences between them can be read at a glance instead of guessed.

## User story
As a visitor, I want to see at which altitude the debris shells sit compared with the ISS and the satellites so that I understand how crowded the ISS's neighbourhood is.

## Current behaviour
- Every object is drawn at its real altitude, mapped by `apps/web/src/orbit/displayRadius.ts`: up to 2,000 km the height is exaggerated 5x (`r = 1 + 5 * alt / 6371`); above that it is compressed logarithmically (`KNEE_R + 1.7 * ln(1 + (alt - 2000) / 2000)`). The order of altitudes is correct, but in 3D, depth hides it: dots in front of the globe overlap dots behind it, and there is no scale.
- The hover card (F017, `apps/web/src/identify.ts`) shows the catalogue range "Altitude X to Y km" (perigee to apogee), not where the object is now.
- Layers are toggled in the toolbar (F011, `apps/web/src/layers.ts`); there is no altitude scale.

## Requirements
- **New layer** `altitude`, label "Altitude", **off by default**, saved like the other layers. Not a heavy layer (F019): it stays available in compact mode.
- **Rings:** when on, draw a thin ring at the visible edge (silhouette) of the sphere for each of these altitudes:
  - ISS: its current altitude (from the latest `/api/iss` reading; until the first reading, 420 km), label "ISS 420 km" with the live value.
  - 800 km, label "800 km" (the main debris shells: Fengyun 1C, Iridium 33 and Cosmos 2251).
  - 2,000 km, label "2,000 km" (top of low Earth orbit, where the display scale changes).
  - 20,200 km, label "GPS 20,200 km", and 35,786 km, label "GEO 35,786 km": only while the Satellites layer is on.
- **Silhouette maths (pure):** `silhouetteCircle(r, d)` returns the circle where a sphere of radius `r`, seen from distance `d`, appears to end: centre offset `r² / d` from the Earth's centre towards the camera, radius `r * sqrt(1 - r² / d²)`. It returns `null` when `d <= r` (the camera is inside that shell); that ring is then not drawn.
- **Ring drawing:** each ring is a 128-segment line loop facing the camera, updated every frame from the camera position, using the `displayRadius` of its altitude. Colour `--muted` at 50% opacity, ISS ring in `--accent`. Rings never hide dots (`depthTest` off, drawn before the points).
- **Labels:** each ring's label sits just outside the ring at its upper right in screen space, in the same style as the Sky labels (F018). Labels never overlap each other: when two would be closer than 14 px, the lower-priority one is hidden (priority: ISS, 800 km, 2,000 km, GPS, GEO).
- **Scale note:** while the layer is on, a one-line note near the bottom right reads "Heights below 2,000 km shown 5x, higher orbits compressed." so nobody reads the rings as a true scale.
- **Live altitude on the hover card (pure):** `altitudeFromDisplayRadius(r)` is the inverse of `displayRadius` (0 for `r <= 1`). The hover card adds "Now 812 km" to its orbit line, computed from the hovered dot's drawn position.

## Acceptance criteria
- [ ] Turning on Altitude shows the ISS, 800 km and 2,000 km rings with labels; turning it off hides them and the note.
- [ ] With Satellites on, the GPS and GEO rings and labels appear too.
- [ ] Rotating the camera so the globe's edge faces the viewer, the debris dots line up around the 800 km ring and the ISS marker sits on the ISS ring.
- [ ] Zooming in so the camera is inside a ring's shell removes that ring without errors.
- [ ] Hovering a debris dot shows "Now ... km" next to the catalogue altitude range.
- [ ] Labels do not overlap at any zoom level.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/displayRadius.ts`: add `altitudeFromDisplayRadius`. `apps/web/src/orbit/displayRadius.test.ts`: cases below.
- `apps/web/src/orbit/altitudeRings.ts` (new, pure): `silhouetteCircle`, `ringsFor(issAltKm, satellitesOn)`, `hideOverlappingLabels`. `apps/web/src/orbit/altitudeRings.test.ts` (new).
- `apps/web/src/scene/altitudeRings.ts` (new): ring lines and label sprites, `update(camera)`.
- `apps/web/src/scene/sky.ts`: export the label sprite helper for reuse.
- `apps/web/src/layers.ts`, `apps/web/src/layers.test.ts`: the `altitude` key (default off).
- `apps/web/src/identify.ts`, `apps/web/src/identify.test.ts`: optional `nowAltitudeKm` on the card.
- `apps/web/src/main.ts`: create the rings, update them per frame, apply the layer, pass `nowAltitudeKm` to the card.
- `index.html`, `apps/web/src/style.css`: the scale note.

## Out of scope
- Colouring dots by altitude.
- A 2D chart of objects per altitude.
- Changing the display scale (`displayRadius`) itself.
- A button that turns the camera to an edge view automatically.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/altitudeRings.test.ts`, `apps/web/src/orbit/displayRadius.test.ts`, `apps/web/src/layers.test.ts`, `apps/web/src/identify.test.ts`
- **Cases:**
  - [x] `silhouetteCircle(2, 4)` has offset `1` and radius `1.7321` (within 0.001).
  - [x] `silhouetteCircle(1, 10)` has offset `0.1` and radius `0.99499` (within 0.0001).
  - [x] `silhouetteCircle(2, 2)` and `silhouetteCircle(2, 1.5)` are `null`.
  - [x] `altitudeFromDisplayRadius(1.329619)` is `420` (within 0.5); `altitudeFromDisplayRadius(1.5)` is `637.1` (within 0.5).
  - [x] `altitudeFromDisplayRadius(3)` is `2576` (within 1), above the 2,000 km knee.
  - [x] `altitudeFromDisplayRadius(0.9)` is `0`.
  - [x] `ringsFor(418, false)` returns altitudes `[418, 800, 2000]` with labels `"ISS 418 km"`, `"800 km"`, `"2,000 km"`; `ringsFor(418, true)` adds `20200` (`"GPS 20,200 km"`) and `35786` (`"GEO 35,786 km"`).
  - [x] `hideOverlappingLabels` with the ISS label at y 100 and the 800 km label at y 108 (same x) hides the 800 km label and keeps the ISS label.
  - [x] `DEFAULT_LAYERS.altitude` is `false`, and a saved state without `altitude` loads it as `false`.
  - [x] `cardLines` with `nowAltitudeKm: 812.4` has an orbit line containing `"Now 812 km"`; without it, no "Now".
- **Red first:** `silhouetteCircle`, `altitudeFromDisplayRadius` and `ringsFor`.
- **Visual check:** Debris and Altitude on, rotate until the globe's edge faces you; repeat with Satellites on and zoomed out to see GPS and GEO.

## Implementation notes
- Ring labels are small HTML labels placed by projecting each ring's upper-right point, not Sky sprites (sprites change size with zoom), so `apps/web/src/scene/sky.ts` is unchanged.
- Follow-up: with 9 layer buttons the desktop toolbar is close to the crew panel at medium widths.
- Still to check by eye: every acceptance criterion except the last.

## Implementation ideas (optional)
- Build one unit circle geometry and reuse it for every ring: per frame, scale it to the silhouette radius, move it to the offset along the camera direction, and turn it to face the camera (`lookAt`). Ask the `threejs-specialist` agent.
- The existing round-trip of `displayRadius` and its inverse is a good property test, but keep the hard-coded values above as the main assertions.

## Open questions and dependencies
- Should the rings also show while the Altitude layer is off but the user is hovering an object (only that object's ring)?
- Depends on F004 (ISS altitude), F015 and F016 (debris and satellites) and F017 (hover card).
