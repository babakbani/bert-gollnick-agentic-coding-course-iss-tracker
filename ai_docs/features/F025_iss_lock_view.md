# F025: ISS lock view (Earth turns beneath the station)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F004, F007, F008, F022

## Goal
The user can lock the camera onto the ISS: the station stays still on screen, just above the Earth, while the Earth's surface flows and turns beneath it in the direction the ISS is flying, like riding along with the crew.

## User story
As a visitor, I want to ride along with the ISS so that I can see the Earth turning beneath it as the astronauts do.

## Current behaviour
- Follow mode (`F`, F008, `apps/web/src/main.ts`): each frame the camera is placed straight above the ISS (`camera.position = marker direction * distance`, target the Earth's centre). The ISS stays centred, but the view looks straight down, north stays up, so the ground moves in a different screen direction depending on where the ISS is, and the view rolls near the poles.
- The Earth is fixed in the scene (CLAUDE.md); the ISS marker moves along its eased fixes and the TLE prediction (`apps/web/src/orbit/propagate.ts`).
- OrbitControls (`apps/web/src/scene/createScene.ts`) handles drag and zoom.

## Requirements
- **New mode, key `L`** ("lock onto ISS"), toggled on and off. `F` keeps today's top-down follow mode.
- **Chase camera (pure maths):** from the ISS position `p` and its direction of travel `v` (scene units), work out
  - `up` = the local vertical, `p` normalised;
  - `ahead` = `v` with its vertical part removed, normalised (the along-track direction);
  - camera position = `p - ahead * back + up * rise`;
  - camera looks at `p + ahead * lead`;
  - camera `up` vector = the local vertical, so the horizon stays level and the ground always flows from the top of the screen towards the bottom.
  Defaults: `back = 0.35`, `rise = 0.15`, `lead = 0.5` (Earth radius is 1).
- **Direction of travel:** from the marker's position now and 1 second later (TLE propagation, or the eased marker positions when no TLE is loaded). If it cannot be worked out (no motion yet), keep the previous camera pose.
- **The Earth does not move:** the camera moves with the ISS; the Earth stays fixed in the scene, so day/night and every other layer stay correct.
- **While locked:** OrbitControls is off; the mouse wheel (or pinch, or `+`/`-`) changes `back` and `rise` together within 0.5x to 4x of the defaults; a drag, `L` again, `F` or `R` leaves the mode. `R` then glides back to the start view (F022).
- **ISS hidden:** if the ISS layer is off or no position is known yet, `L` does nothing and the hint says so for 3 seconds ("ISS position not available").
- A short line in the controls hint (F008) adds `L lock onto ISS`.

## Acceptance criteria
- [ ] Pressing `L` keeps the ISS at the same spot on screen while the Earth's surface moves beneath it, from the top of the screen towards the bottom.
- [ ] The horizon stays level, also when the ISS passes its northern and southern turning points.
- [ ] The day/night shading and other layers stay in the right place on the Earth.
- [ ] Scrolling while locked moves the camera nearer to or further from the ISS within the limits.
- [ ] Dragging, `L`, `F` or `R` leave the mode; `R` glides back to the start view.
- [ ] With the ISS layer off, `L` does nothing and shows the short message.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/chaseCamera.ts` (new, pure): `chasePose(p, v, opts)` and `travelDirection(now, later)`.
- `apps/web/src/orbit/chaseCamera.test.ts` (new).
- `apps/web/src/controls.ts`, `apps/web/src/controls.test.ts`: `l` maps to a new `toggleLock` action.
- `apps/web/src/main.ts`: lock state, per-frame camera update, wheel handling while locked, leaving the mode.
- `apps/web/index.html`: `L` in the controls hint.

## Out of scope
- Rotating the Earth mesh itself (the convention keeps the Earth fixed).
- A view from inside the station or a first-person cupola view.
- Changing follow mode (`F`).
- Smoothly animating into or out of the locked view (it switches at once; a later spec could reuse F022's tween).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/chaseCamera.test.ts`, `apps/web/src/controls.test.ts`
- **Cases:**
  - [x] `chasePose([1.33, 0, 0], [0, 0, -1])` gives position `[1.48, 0, 0.35]`, look-at `[1.33, 0, -0.5]` and up `[1, 0, 0]` (within 0.0001).
  - [x] A direction with a vertical part, `[0.2, 0, -1]`, gives the same pose as `[0, 0, -1]` (vertical part removed).
  - [x] With `back` and `rise` doubled, the position is `[1.63, 0, 0.7]`.
  - [x] A zero direction `[0, 0, 0]`, or one pointing straight up `[1, 0, 0]`, returns `null`.
  - [x] `travelDirection([1, 0, 0], [1, 0, -0.01])` is `[0, 0, -1]` (normalised); equal points return `null`.
  - [x] `keyToAction("l")` and `keyToAction("L")` give `"toggleLock"`; `applyAction("toggleLock", target)` calls `target.toggleLock` once.
  - [x] Regression: `keyToAction("f")` is still `"toggleFollow"` and `keyToAction("r")` still `"reset"`.
- **Red first:** `chasePose` and `travelDirection`, then the key mapping.
- **Visual check:** lock on for a few minutes, including a pass over the far north or south of the orbit; scroll while locked; leave with drag, `L`, `F` and `R`.

## Implementation ideas (optional)
- Plain `[x, y, z]` arrays keep `chaseCamera.ts` free of three.js; `main.ts` copies the pose into `camera.position`, `camera.up` and `camera.lookAt`.
- Restore `camera.up` to `(0, 1, 0)` when leaving the mode, or OrbitControls will keep the tilted up vector.
- Ask the `threejs-specialist` agent to check the near-plane setting (0.1) does not clip the ISS marker at the closest zoom.

## Open questions and dependencies
- Decided (2026-12-05): `L` is a new mode next to `F`, key only; the camera hovers at an angle behind and above the ISS while the Earth moves below.
- Depends on F004 (marker), F007 (TLE propagation), F008 (keys) and F022 (reset glide).

## Implementation notes (2026-12-05)
- OrbitControls is disabled while locked and `controls.update()` is skipped, so it cannot fight the chase camera.
- A small `#toast` element shows "ISS position not available" for 3 seconds.
- The direction of travel uses the app clock (F028), so the lock view also works while time is sped up.
- Unticked acceptance criteria are visual: check them in the browser.
