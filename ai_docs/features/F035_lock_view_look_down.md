# F035: Lock view looks 30 degrees down

**Status:** Implemented (2026-12-06)
**Created:** 2026-12-06
**Related specs:** F025, F033

## Goal
In the lock view (`L`), the camera aims 30 degrees below the horizon instead of almost straight ahead, so more of the Earth fills the screen and the user sees the ground passing beneath the ISS as it flies.

## User story
As a visitor riding along with the ISS, I want the camera to look down towards the Earth so that I see more of the surface flowing below the station.

## Current behaviour
- `L` (F025) calls `chasePose(p, v, { back, rise })` in `apps/web/src/orbit/chaseCamera.ts` from `rideAlong()` in `apps/web/src/main.ts`.
- The camera sits at `p - ahead * back + up * rise` and looks at `p + ahead * lead`. With the defaults (`back = 0.35`, `rise = 0.15`, `lead = 0.5`) the view direction is `0.85 * ahead - 0.15 * up`, which is only about 10 degrees below the local horizontal. Much of the screen shows the horizon and space.
- The camera has a 45 degree vertical field of view (`apps/web/src/scene/createScene.ts`).

## Requirements
- **New option `pitchDeg` (pure maths)** on `chasePose`. When it is given, the look-at point is `position + (cos(pitch) * ahead - sin(pitch) * up)`, a point 1 unit along a ray tilted `pitchDeg` below the local horizontal. The local horizontal and `up` are taken at the ISS, as today.
- When `pitchDeg` is not given, `chasePose` behaves exactly as today (look at `p + ahead * lead`), so the F025 tests stay valid.
- **New constant `LOCK_PITCH_DEG = 30`** in `chaseCamera.ts`.
- `rideAlong()` in `main.ts` passes `pitchDeg: LOCK_PITCH_DEG`.
- **Zoom keeps the angle:** scrolling or `+`/`-` while locked still scales `back` and `rise` (0.5x to 4x); the 30 degree pitch does not change with zoom.
- **The ISS stays on screen:** with the default `back` and `rise`, the ISS is about 23 degrees below the horizontal seen from the camera, so it sits about 7 degrees above the middle of the screen, inside the 45 degree field of view.
- Everything else about the lock view stays as it is: horizon level, camera up = local vertical, Earth fixed, the same ways to leave the mode.

## Acceptance criteria
- [ ] With `L` on, the Earth fills clearly more of the screen than before, and the ground flows from the top of the screen towards the bottom beneath the ISS.
- [ ] The ISS stays visible at a fixed spot on screen, a little above the middle.
- [ ] The horizon stays level, also over the far north and south of the orbit.
- [ ] Zooming in and out while locked keeps the same downward angle.
- [ ] Follow mode (`F`, F033) and the reset view (`R`, F022) look the same as before.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/chaseCamera.ts`: `pitchDeg` in `ChaseOptions`, the pitched look-at in `chasePose`, and `LOCK_PITCH_DEG`.
- `apps/web/src/orbit/chaseCamera.test.ts`: the cases below.
- `apps/web/src/main.ts`: `rideAlong()` passes `pitchDeg: LOCK_PITCH_DEG`.
- `README.md`: the F035 row in the feature list, if the list has one row per feature.
- `CLAUDE.md`: "F001 to F035 implemented".

## Out of scope
- A slider, setting or key to change the pitch angle.
- Moving the camera itself (the `back` and `rise` defaults stay the same).
- Animating the change in angle when entering the lock view.
- Changes to follow mode (`F`) or the reset animation.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/chaseCamera.test.ts`
- **Cases** (hand-computed; ISS at `p = [1.33, 0, 0]` moving towards `-Z`, so `up = [1, 0, 0]`, `ahead = [0, 0, -1]`, camera position `[1.48, 0, 0.35]`; cos 30 = 0.8660254, sin 30 = 0.5):
  - [x] **Red first:** `chasePose([1.33, 0, 0], [0, 0, -1], { pitchDeg: 30 })` gives look-at `[0.98, 0, -0.5160254]`, position `[1.48, 0, 0.35]` and up `[1, 0, 0]` (within 1e-6).
  - [x] **Red first:** the unit view direction (look-at minus position) of that pose is `[-0.5, 0, -0.8660254]`, so it points 30 degrees below the horizontal.
  - [x] Zoomed out: `chasePose([1.33, 0, 0], [0, 0, -1], { back: 0.7, rise: 0.3, pitchDeg: 30 })` gives position `[1.63, 0, 0.7]` and look-at `[1.13, 0, -0.1660254]` (same angle).
  - [x] `pitchDeg: 0` gives look-at `[1.48, 0, -0.65]` (level, straight ahead).
  - [x] A vertical part in the velocity, `[0.2, 0, -1]` with `pitchDeg: 30`, gives the same pose as `[0, 0, -1]`.
  - [x] Edge case: `pitchDeg: 30` with a zero direction `[0, 0, 0]` still returns `null`.
  - [x] **Regression:** without `pitchDeg`, look-at is still `[1.33, 0, -0.5]` (the existing F025 test stays unchanged and green).
  - [x] `LOCK_PITCH_DEG` is `30`.
- **Visual check:** run the app, press `L` at 1x and at 600x, scroll in and out, and watch a full orbit including the far north and south.

## Implementation ideas (optional)
- Inside `chasePose`, after `position` is known: `const t = pitchDeg * Math.PI / 180; lookAt = position + ahead * cos(t) - up * sin(t)`.
- `camera.lookAt` only uses the direction, so the distance of 1 unit is arbitrary; it just keeps the test values simple.

## Open questions and dependencies
- Decided (2026-12-06): 30 degrees in total below the horizontal (today about 10), not 30 degrees more.
- Depends on F025 (lock view and `chasePose`).

## Implementation notes (2026-12-06)
- Red: 5 of the 7 new tests failed (pitch ignored, `LOCK_PITCH_DEG` missing); the vertical-velocity and `null` cases already held. Green after the change: 285 web tests, 45 API tests.
- `npm run build` and `./scripts/up.sh` pass; http://localhost:8081 returns 200 and `/api/health` returns ok.
- Unticked acceptance criteria are visual: check them in the browser with `L`.
