# F022: Animated reset view

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F008, F019

## Goal
Pressing `R` no longer jumps to the start view. The globe turns towards it, starting slowly, speeding up until halfway, then slowing down to a gentle stop exactly at the start view; the zoom moves the same way, in or out. The user keeps their sense of where they are, and the reset feels like a smooth slingshot instead of a cut.

## User story
As a visitor who has rotated and zoomed around, I want `R` to glide me back to the start view so that I can see how my view relates to it and do not lose my bearings.

## Current behaviour
`apps/web/src/main.ts`, `cameraTarget.reset()` (called from `applyAction('reset', ...)` in `apps/web/src/controls.ts` when `R` is pressed): stops follow mode, sets `controls.target` to the Earth's centre, calls `frameCamera()` (F019), which puts the camera along `DEFAULT_CAMERA_POSITION` `{ x: 4, y: 1, z: 0 }` at `defaultCameraDistance(camera.aspect)`, and turns `autoRotate` back on. All in one frame: the view jumps. `apps/web/src/interpolate.ts` already has `easeInOut(t) = t² (3 - 2t)`: speed 0 at the start, highest at t = 0.5, 0 at the end.

## Requirements
- **Path:** the camera direction (seen from the Earth's centre) turns along the shortest great circle from where it is to the start direction, while the camera stays pointed at the Earth. The globe appears to rotate towards the start view, not to jump.
- **Speed profile:** progress `p = easeInOut(elapsed / duration)`. The turn starts at zero speed, speeds up until halfway (in time and in angle), then slows down to zero speed on arrival. Rotation, zoom and target all use the same `p`, so they arrive together.
- **Zoom:** the distance moves from the current distance to `defaultCameraDistance(aspect)` (F019) with `p` on a log scale (`d = d0 * (d1 / d0) ^ p`), so zooming out from close in and zooming in from far away both feel even. Too far out brings the user in, too close in takes them out.
- **Target:** `controls.target` moves from where it is (for example after follow mode) to the Earth's centre with the same `p`.
- **Duration (pure):** `resetDuration(angleRad, fromDist, toDist)` is `0.8 s + 1.2 s * angle / π`, plus 0.4 s when the distance changes by more than a factor of 2, at most 2.4 s. When the camera is already within 0.5° and 1% of the start view, there is no animation: it snaps (duration 0).
- **Opposite side:** when the start direction is almost exactly behind the camera (angle above 179.5°), the turn goes around the Earth's axis (world up, +Y), so the globe spins sideways instead of flipping over a pole. If both directions lie on the Y axis, turn around +X instead.
- **Interruptions:** a mouse drag, a wheel or pinch zoom, or any camera key stops the animation where it is and hands control back. `R` again during the animation starts a new one from the current position. `F` stops it and starts follow mode.
- **During and after:** follow mode is off and `autoRotate` is off while it runs; `autoRotate` turns back on when it arrives (as today). The distance always stays within `MIN_DISTANCE` and `MAX_DISTANCE`.
- **Reduced motion:** when the user's system asks for reduced motion (`prefers-reduced-motion: reduce`), `R` jumps as today.
- **Pure core:** the maths lives in a module without three.js or the DOM, so it is unit tested; `main.ts` only runs it each frame.

## Acceptance criteria
- [ ] After rotating halfway around the globe and pressing `R`, the globe turns back smoothly, visibly slow at the start and the end and fastest in the middle, and stops exactly at the start view.
- [ ] Zoomed far out, `R` brings the camera in while turning; zoomed close in, `R` takes it out.
- [ ] Pressing `R` at the start view does nothing visible.
- [ ] Dragging during the animation stops it immediately and the drag works as usual.
- [ ] With reduced motion turned on in the OS, `R` jumps straight to the start view.
- [ ] The camera never flips upside down, including from directly behind the start view.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/cameraTween.ts` (new, pure): `resetDuration`, `slerpDirection`, `lerpDistanceLog`, `tweenFrame`.
- `apps/web/src/cameraTween.test.ts` (new).
- `apps/web/src/main.ts`: `cameraTarget.reset()` starts the animation; a per-frame step (`view.onFrame`); cancel on controls `start`, wheel, camera keys and `F`; reduced-motion check.

## Out of scope
- Animating other camera moves (keyboard orbit steps, follow mode start).
- A user setting for the animation speed.
- Changing where the start view is (F019's framing stays).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/cameraTween.test.ts`
- **Cases:**
  - [x] `resetDuration(Math.PI, 4.123, 4.123)` is `2.0`; `resetDuration(Math.PI / 2, 4.123, 4.123)` is `1.4`.
  - [x] `resetDuration(0, 10, 4.123)` is `1.2` (zoom only, more than 2x); `resetDuration(Math.PI, 1.3, 4.123)` is `2.4` (capped).
  - [x] `resetDuration(0.005, 4.123, 4.14)` is `0` (already there: under 0.5° and under 1%).
  - [x] `slerpDirection([1,0,0], [0,0,-1], 0.5)` is `[0.7071, 0, -0.7071]` (within 0.0001); at `t = 0` it is the start, at `t = 1` the end.
  - [x] `slerpDirection([1,0,0], [-1,0,0], 0.5)` is `[0, 0, -1]` (turns about +Y); `slerpDirection([0,1,0], [0,-1,0], 0.5)` is `[0, 0, 1]` (turns about +X).
  - [x] `lerpDistanceLog(10, 2.5, 0.5)` is `5`; `lerpDistanceLog(10, 2.5, 0)` is `10`; `lerpDistanceLog(10, 2.5, 1)` is `2.5`.
  - [x] Speed profile: with `easeInOut`, progress at 25%, 50% and 75% of the time is `0.15625`, `0.5` and `0.84375`; the progress made in the 10% of time around the middle (0.45 to 0.55) is larger than in the first 10% (0 to 0.1).
  - [x] `tweenFrame(start, end, elapsed)` at `elapsed = 0` returns the start view, at `elapsed >= duration` returns exactly the end view and `done: true`.
- **Red first:** `resetDuration`, `slerpDirection` and `lerpDistanceLog`.
- **Visual check:** rotate to the far side and zoom out, press `R`; zoom fully in, press `R`; drag mid-animation; turn on reduced motion and press `R`.

## Implementation notes
- OrbitControls damping is switched off while the animation runs and back on when it ends or is interrupted.
- Still to check by eye: every acceptance criterion except the last.

## Implementation ideas (optional)
- Store the start of the animation once (direction, distance, target, start time, duration) and compute each frame from it; never step from the previous frame, so a slow frame cannot make it overshoot.
- Directions as plain `[x, y, z]` arrays keep `cameraTween.ts` free of three.js; `main.ts` converts to and from `Vector3`.
- Disable OrbitControls damping for the animation's frames, or call `controls.update()` after setting the camera, so damping does not drag the camera off the path.

## Open questions and dependencies
- Is 0.8 s to 2.4 s the right length, or should it feel slower and more cinematic?
- Depends on F008 (reset key) and F019 (`defaultCameraDistance`).
