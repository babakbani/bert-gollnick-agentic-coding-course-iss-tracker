# F013: Spacewalk astronaut

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F004, F011, F012

## Goal
A cartoon astronaut floats beside the ISS marker on a curved tether, gently drifting, and a toolbar button turns it on and off. It adds a playful, human touch to the tracker.

## User story
As a visitor, I want to see a little astronaut on a spacewalk tethered to the ISS so that the station feels alive, and I want to hide it when I only want the data.

## Current behaviour
The ISS is a sprite (`apps/web/src/scene/issMarker.ts`) positioned each frame in `apps/web/src/main.ts` with `markerPosition()`. The toolbar (`apps/web/src/ui/toolbar.ts`, state in `apps/web/src/layers.ts`) has four toggles: ISS, Astronauts (crew panel), Orbit, Day/night. There is no astronaut figure.

## Requirements
- A cartoon astronaut sprite (self-made SVG in `apps/web/public/icons/astronaut.svg`: white suit, round helmet with an amber visor, backpack).
- The astronaut stays near the ISS marker (0.07 to 0.11 scene units away) and slowly drifts back and forth around it (one full sway every 8 s), always on the space side of the station (never inside the globe).
- A tether line joins the ISS marker to the astronaut as a gentle curve (quadratic Bezier, 24 segments), redrawn every frame.
- A fifth toolbar button **Spacewalk** toggles the astronaut and tether. It is on by default and saved with the other layers.
- The astronaut and tether only show while the ISS layer is on and the marker has a position.
- The position maths is pure (no three.js, no DOM) so it can be unit tested.

## Acceptance criteria
- [ ] With Spacewalk on, a cartoon astronaut floats next to the ISS on a curved tether and drifts gently.
- [ ] The astronaut follows the ISS as it moves round the globe.
- [ ] Clicking Spacewalk hides the astronaut and tether; clicking again shows them.
- [ ] Turning the ISS layer off also hides the astronaut and tether.
- [ ] The Spacewalk choice survives a reload.

## Affected files
- `apps/web/src/spacewalk.ts` (new): `spacewalkPose(iss, timeMs)` and `tetherPoints(a, control, b, segments)`.
- `apps/web/src/spacewalk.test.ts` (new).
- `apps/web/src/layers.ts`: new `spacewalk` key and label.
- `apps/web/src/layers.test.ts`: expectations for five layers.
- `apps/web/src/scene/astronaut.ts` (new): astronaut sprite and tether line.
- `apps/web/public/icons/astronaut.svg` (new asset).
- `apps/web/src/main.ts`: update pose and tether each frame; apply the layer.

## Out of scope
- Several astronauts, animation frames or a 3D model.
- Linking the figure to real spacewalk schedules.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/spacewalk.test.ts` and `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] For an ISS at (1.33, 0, 0), the astronaut is between 0.07 and 0.11 from the ISS at t = 0, 2000, 4000 and 6000 ms.
  - [x] The astronaut is never closer to the Earth's centre than the ISS minus 0.01 (stays on the space side), sampled over 8 s.
  - [x] The pose repeats after one 8000 ms period (positions at t and t + 8000 equal within 1e-9).
  - [x] The astronaut moves: positions at t = 0 and t = 2000 differ by more than 0.01.
  - [x] It works over the North Pole (ISS at (0, 1.33, 0)): distance still within 0.07 to 0.11, no NaN.
  - [x] `tetherPoints(a, c, b, 24)` returns 25 points, the first equals `a`, the last equals `b`.
  - [x] The tether midpoint for a = (0,0,0), c = (1,1,0), b = (2,0,0) is (1, 0.5, 0) (Bezier at t 0.5).
  - [x] `DEFAULT_LAYERS` includes `spacewalk: true`; a saved state without `spacewalk` loads it as `true`.
- **Red first:** all of the above.
- **Visual check:** the astronaut and tether in the browser, and the Spacewalk and ISS toggles.

## Implementation ideas (optional)
Build a local frame at the ISS: radial `up`, `east = normalize(Y x up)` (fall back to X near the poles), `north = up x east`. Sway the astronaut on a small arc in the east/north plane with a slight outward lift; put the tether's control point between them, pushed outward, so it bows away from the Earth.

## Open questions and dependencies
- None. Defaults chosen: button label "Spacewalk", on by default.

## Implementation notes
- Pure maths in `apps/web/src/spacewalk.ts`; sprite and tether in `apps/web/src/scene/astronaut.ts` (sprite 0.07 scene units); wired in `apps/web/src/main.ts`.
- The four existing layer tests that list every toggle were updated for the fifth key (a spec change, not a weakened test), and one test was added for older saved states without `spacewalk`.
- Visual checks still needed: the astronaut and tether next to the ISS, the gentle drift, and the Spacewalk and ISS toggles.
