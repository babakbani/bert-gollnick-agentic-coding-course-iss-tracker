# F028: Real Earth turn, pause, and time speed-up

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05 (revised the same day: real rate and a simulated clock)
**Related specs:** F004, F007, F008, F009, F016, F018, F022, F025, F027

## Goal
The view turns with the real Earth (once per sidereal day), can be paused and resumed, and the user can speed up time (60x, 600x, 3600x) so the Earth's turn, day and night, the Sun, Moon and planets, the ISS and every satellite run faster together; one click returns to live.

## User story
As a visitor, I want to watch a whole day pass in seconds, and pause the turning when I want to study one place, so that I understand how the ISS, the satellites and day and night move together.

## Current behaviour
- The Earth never rotates in the scene (CLAUDE.md: the Earth stays fixed, day/night comes from moving the Sun). The visible spin is the camera circling: `controls.autoRotate = true`, `autoRotateSpeed = 0.3` in `apps/web/src/scene/createScene.ts`, about one turn every 200 s, not the real rate. `apps/web/src/main.ts` switches `autoRotate` on and off in several places (drag, keys, follow, reset).
- Everything time-based reads the real clock: the Sun (`updateSun`, every 60 s), the Sky (`updateSky`, every 60 s), the satellite and debris worker (`tick` posts `Date.now()`), the ISS (live fixes every 5 s, TLE fallback with `propagateAt(tle, new Date())`), the trail and the predicted orbit.

## Requirements
- **App clock (pure):** one simulated clock is the only source of time. `simTime(clock, realNowMs)` is `simAnchor + (realNow - realAnchor) * rate`. Changing the rate re-anchors so time never jumps. `isLive(clock)` is true at rate 1 with the simulated time within 2 s of real time. "Back to live" sets rate 1 and simulated time = real time.
- **Speed steps:** `1x, 60x, 600x, 3600x` (1 minute, 10 minutes, 1 hour per second). Chosen with a small segmented control at the bottom right; the current step is pressed (`aria-pressed`).
- **Real Earth turn:** the camera turns about the Earth's axis (+Y) by `-2π * Δt_sim / 86164.0905 s` each frame (the Earth turns eastward, so a camera fixed in space moves westward relative to it). Replaces OrbitControls `autoRotate`. At 1x this is too slow to see, as asked; at 3600x one turn takes about 24 s.
- **Pause (`P` and a button):** pauses and resumes only the camera turn, not time. While paused nothing restarts the turn, including `R` (the F022 glide still runs). Saved in `localStorage` (`iss-tracker.spinPaused`); unreadable data means not paused.
- **When the turn runs (pure):** `shouldSpin({ paused, userMoved, following, locked, tweening })`: true only when all are false; `main.ts` applies it in one place.
- **Everything follows the app clock:** the Sun and day/night, the Sky, the satellite and debris worker, the time zone labels (F027) and the altitude ring of the ISS. Updates run every frame while sped up and at the old intervals at 1x.
- **The ISS while not live:** the marker, spacewalker, trail and predicted orbit use the TLE at the simulated time (trail: 90 minutes back from it; prediction: next 92 minutes), recomputed at most once per real second. Live fixes are still polled and shown again on "Back to live". The info panel shows the propagated latitude, longitude and altitude, speed from the TLE, and "Simulated HH:MM:SS UTC" in place of "Last updated".
- **Back to live:** a "Live" button appears next to the speed steps whenever the clock is not live; it returns to rate 1 and real time.
- **Keys:** `P` pauses or resumes the turn. Ignored while typing (F008). The controls hint lists it.

## Acceptance criteria
- [ ] At 1x the globe holds still to the eye; at 3600x it turns once in about 24 s, westward-moving camera (Africa slides towards the right edge, then the Americas come into view).
- [ ] At 3600x day and night sweep across the Earth in step with the turn, the ISS circles about every 1.5 s, and satellites move faster.
- [ ] `P` and the button stop the turn while time keeps running (day/night and the ISS still move); pressing again resumes it.
- [ ] While paused, `R` glides back and the turn does not restart.
- [ ] "Live" returns to real time and rate 1; the info panel shows live data again within 5 s.
- [ ] Reloading keeps the paused choice; the speed always starts at 1x and live.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/simClock.ts` (new, pure): `createClock`, `simTime`, `setRate`, `backToLive`, `isLive`, `SPEEDS`, `spinAngle`, `formatSimTime`.
- `apps/web/src/simClock.test.ts` (new).
- `apps/web/src/spin.ts` (new, pure): `shouldSpin`, `loadSpinPaused`, `saveSpinPaused`; `apps/web/src/spin.test.ts` (new).
- `apps/web/src/controls.ts`, `apps/web/src/controls.test.ts`: `p` maps to `toggleSpin`.
- `apps/web/src/data/objectLayer.ts`: the worker tick uses the app clock.
- `apps/web/src/scene/createScene.ts`: `autoRotate` off.
- `apps/web/src/main.ts`: the clock, the turn, simulated ISS, Sun and Sky updates, pause and speed UI.
- `apps/web/src/ui/infoPanel.ts`: simulated mode text.
- `apps/web/index.html`, `apps/web/src/style.css`: the pause button, speed steps, Live button, hint.

## Out of scope
- Running time backwards or picking a date.
- Speed steps other than the four above.
- Simulating crew changes or upstream data at other times (the crew list stays live).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/simClock.test.ts`, `apps/web/src/spin.test.ts`, `apps/web/src/controls.test.ts`
- **Cases:**
  - [x] A clock created at real time 1,000 ms is live; 10 s of real time later at 1x its time is 11,000 ms.
  - [x] Set to 60x at real 11,000 ms: at real 12,000 ms the time is 71,000 ms (no jump at the switch).
  - [x] Back to live at real 20,000 ms: time 20,000 ms, rate 1, `isLive` true.
  - [x] At 1x but 5 s ahead of real time, `isLive` is false.
  - [x] `SPEEDS` is `[1, 60, 600, 3600]`.
  - [x] `spinAngle(86164.0905)` is `-2π`; `spinAngle(3600)` is `-0.2625...` within 1e-6 (one hour turns the camera 15.04° westward).
  - [x] `formatSimTime(2026-12-05 12:05:09 UTC)` is `"Simulated 12:05:09 UTC"`.
  - [x] `shouldSpin` all false is `true`; `paused` alone is `false`; each of `userMoved`, `following`, `locked`, `tweening` alone is `false`.
  - [x] `saveSpinPaused(true)` then `loadSpinPaused` gives `true`; missing or invalid data gives `false`.
  - [x] `keyToAction("p")` and `"P"` give `"toggleSpin"`; `applyAction("toggleSpin", t)` calls `t.toggleSpin`; regression: `"r"` is still `"reset"`.
- **Red first:** the clock cases and `spinAngle`, then `shouldSpin`, storage and the key.
- **Visual check:** each speed step for a minute; pause and resume; `R` while paused; Live.

## Implementation ideas (optional)
- `spinAngle(3600)` by hand: 2π * 3600 / 86164.0905 = 0.262516 rad.
- Keep `Date.now()` and `new Date()` out of time-dependent code; pass the app clock's time instead.

## Open questions and dependencies
- Decided (2026-12-05): the whole app clock speeds up, steps 1x, 60x, 600x, 3600x.
- Depends on F007 (TLE propagation), F009 (Sun), F018 (Sky), F022 (reset glide), F025 (lock view, for `locked`).

## Implementation notes (2026-12-05)
- `isLive(clock, realNow)` takes the real time as a second argument, so it stays pure.
- Two extra tested helpers in `apps/web/src/orbit/simIss.ts`: `periodFromTle` (speed in the info panel via `orbitalSpeedKmh` from F026) and `inEarthShadow` (Sunlight row while simulated, cylindrical shadow model).
- The scattered `controls.autoRotate` assignments became one `spinBlocked` flag fed into `shouldSpin`; resuming with P or the button also clears it.
- While sped up, the satellite and debris worker is ticked up to 10 times a second (never queuing ticks), the Sun and Sky every 100 ms.
- On phones the time controls sit above the info strip and the crew panel moved up to make room.
- Unticked acceptance criteria are visual: check them in the browser.
