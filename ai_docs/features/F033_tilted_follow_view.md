# F033: Tilted follow view (the orbit shows as a curve)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F008, F025, F028, F029, F031

## Goal
In follow mode (`F`) the camera looks at the ISS from slightly to the side of its orbit instead of from straight above, so the trail and the predicted orbit show as a curve around the Earth instead of a straight line.

## User story
As a visitor following the ISS, I want to see its path curve around the globe so that I can understand where it has been and where it is going.

## Current behaviour
- `toggleFollow` in `apps/web/src/main.ts` turns `following` on. Every frame (`view.onFrame`), the camera is put on the line from the Earth's centre through the ISS, at the current zoom distance, looking at the centre:
  `camera.position.copy(marker.position).normalize().multiplyScalar(dist)`.
- The camera is therefore always inside the plane of the ISS orbit. A circle seen from inside its own plane is a straight line, so the trail (F029) and the dashed predicted orbit look like one straight line through the ISS (user screenshots 2026-12-05, taken with `F` on; checked against the real TLE: the trail's points all lie on one line on screen).
- The lock view (`L`, F025) already works out the direction of travel with `travelDir()` in `main.ts` and the pure helpers in `apps/web/src/orbit/chaseCamera.ts`.

## Requirements
- **Tilted direction (pure):** `followDirection(p, v, tiltDeg)` in `apps/web/src/orbit/chaseCamera.ts` returns the unit direction from the Earth's centre to the camera:
  - `u` = unit vector towards the ISS (`p` normalised);
  - `n` = unit orbit normal, `p × v` normalised (for the ISS, an eastward orbit, this points to the northern side);
  - result = `cos(tilt) · u + sin(tilt) · n`.
  - Returns `null` when `p` is zero or `v` is parallel to `p` (no usable orbit plane).
- **Default tilt: 30 degrees** (`FOLLOW_TILT_DEG = 30`). Seen from 30 degrees out of the orbit plane, the orbit appears as an ellipse about half as tall as it is wide (sin 30° = 0.5), so it clearly curves, while the ISS stays close to the middle of the view.
- **In follow mode** the camera sits at the current zoom distance along `followDirection(marker, travelDir(), FOLLOW_TILT_DEG)`, still looking at the Earth's centre, with north kept up as today (`camera.up` is not changed, unlike the lock view).
- **No direction yet** (first frame, no TLE and no movement): keep the last good direction, or use today's straight-above direction if there is none.
- Everything else about follow mode stays as it is: scroll zooms, a drag or `R` leaves it, `L` still switches to the lock view, the spin stays off while following (F028).

## Acceptance criteria
- [ ] With `F` on, the orange trail and the dashed predicted orbit curve around the Earth; no straight line through the ISS.
- [ ] The view follows the ISS smoothly, without jumps, also over the far north and south of its orbit. The ISS sits off to the side of the globe, about half an Earth radius from the middle (accepted 2026-12-05: kept as is, because the curve is easy to see).
- [ ] North stays up on screen.
- [ ] Zooming in and out still works in follow mode, and a drag, `R` or `L` still leaves it as before.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/chaseCamera.ts`: `followDirection` and `FOLLOW_TILT_DEG`.
- `apps/web/src/orbit/chaseCamera.test.ts`: cases below.
- `apps/web/src/main.ts`: the `if (following)` block in `view.onFrame` uses `followDirection` with `travelDir()`, and keeps the last good direction.
- `README.md`: the note about the straight trail in follow mode is removed or reworded.

## Out of scope
- A setting or slider for the tilt angle.
- Changing the lock view (`L`, F025) or the reset animation (F022).
- Moving the camera behind the ISS (that is the lock view).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/chaseCamera.test.ts`
- **Cases** (hand-computed; ISS on the equator at lon 0, so `p = [1, 0, 0]`, moving east towards lon 90E, which is `-Z`, so `v = [0, 0, -1]`, orbit normal `p × v = [0, 1, 0]`):
  - [x] **Regression:** `followDirection([1, 0, 0], [0, 0, -1], 30)` is `[0.8660254, 0.5, 0]` (within 1e-6), not today's straight-above `[1, 0, 0]`.
  - [x] `followDirection([1, 0, 0], [0, 0, -1], 0)` is `[1, 0, 0]` (no tilt is today's view).
  - [x] `followDirection([2, 0, 0], [0, 0, -1], 30)` is also `[0.8660254, 0.5, 0]` (the ISS distance does not matter).
  - [x] `followDirection([1, 0, 0], [1, 0, -1], 30)` is `[0.8660254, 0.5, 0]` (a vertical part in the velocity does not matter).
  - [x] The result has length 1 for `followDirection([0.6, 0.8, 0], [0, 0, -1], 30)` (within 1e-9).
  - [x] `followDirection([0, 0, 0], [0, 0, -1], 30)` and `followDirection([1, 0, 0], [2, 0, 0], 30)` are `null`.
  - [x] `FOLLOW_TILT_DEG` is `30`.
- **Red first:** the regression case and the `null` cases.
- **Visual check:** press `F` at 1x and at 600x; watch for a full orbit at 600x, including the far north and south.

## Implementation ideas (optional)
- `travelDir()` in `main.ts` already gives the direction of travel from the TLE (or from the marker's movement); reuse it for `v`.
- For an eastward, prograde orbit like the ISS, `p × v` always points to the north side, so the tilt never flips sides during an orbit.

## Open questions and dependencies
- Decided (2026-12-05): 30 degrees.
- Depends on F008 (follow mode), F025 (`travelDir`, chase helpers) and F029 (the trail).

## Implementation notes (2026-12-05)
- `followDirection` divides each part by its own length instead of normalising twice; same result.
- The remembered direction is cleared when follow mode is toggled, so a new follow starts from the current orbit.
- README: F033 row, test count, and the screenshot note reworded. CLAUDE.md: F001 to F033.
- Unticked acceptance criteria are visual: check them in the browser.
