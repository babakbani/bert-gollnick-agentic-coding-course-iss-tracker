# F031: Fix the straight trail line (bugfix)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F007, F028, F029

## Goal
The ISS trail is always drawn as a curve along the orbit, never as a straight line from the ISS to the edge of the globe, also while time is sped up.

## User story
As a visitor speeding up time, I want the trail to follow the orbit so that the picture is correct and I can trust what I see.

## Current behaviour
**Steps to reproduce:**
1. Open the app with ISS and Orbit on.
2. Click 60x, 600x or 3600x and wait at least 5 seconds.

**Expected:** a curved trail behind the ISS (the last 90 minutes at the simulated time) and the dashed predicted orbit.

**Actual:** within 5 seconds the trail turns into one straight orange line from the ISS to a point near the edge of the globe (user screenshots 2026-12-05: "1. Main picture", "2. Hover card", "4. Time speed-up", all taken while "Simulated" was showing).

**Cause (found by reading the code):**
- While time is not live, `simulateIss()` in `apps/web/src/main.ts` sets the trail from the TLE (181 points), once per real second.
- But live readings keep arriving every 5 s, and `onIss()` still calls `paths.setTrail(trail.points())`, which replaces the simulated trail with the live one. The live trail ends at the real ISS position.
- Since F029, the ribbon in `apps/web/src/scene/paths.ts` always ends at the marker (`head`). While sped up, the marker is at the simulated position, up to hours of orbit away from the last live point. The ribbon joins them with one straight segment.
- The same straight join can appear without speed-up when the live trail has a gap, for example after the browser tab was hidden and polling paused (`visibilitychange` in `main.ts`).

## Requirements
- **Trail source (pure):** a small trail-source module decides which points the trail shows:
  - `onLiveFix(point, live)`: always adds the point to the live history; returns the points to draw only when `live` is true, otherwise `null` (leave the simulated trail alone).
  - `onSimulated(points)`: returns those points (the simulated trail).
  - `onBackToLive()`: returns the live history.

  `main.ts` uses it in `onIss`, `simulateIss` and `onClockChange` instead of calling `paths.setTrail` directly with `trail.points()`.
- **Safety net at the head (pure):** `attachHead(points, head, maxGap)` returns the points to draw. It ends at `head` only when `head` is within `maxGap` scene units of the last point; otherwise it returns `points` unchanged (no join). `paths.ts` uses it with `maxGap = 0.1`. For scale: the ISS covers about 0.0075 scene units in a 5 s glide, so 0.1 allows normal gliding with plenty of margin while a jump of minutes or hours is never joined.
- The newest live point is still replaced by the marker while gliding (F029 behaviour), when the head is close enough.
- No change to the trail's look, length or colour (F029), or to the predicted orbit.

## Acceptance criteria
- [ ] At 60x, 600x and 3600x the trail stays a curve along the orbit for at least a minute (no straight line appears when live readings arrive).
- [ ] "Live" brings back the live trail, ending at the marker.
- [ ] After hiding the tab for a few minutes and coming back, there is no straight line from the old trail to the ISS.
- [ ] At 1x, the trail still ends exactly at the gliding marker (no gap, F029).
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/trailSource.ts` (new, pure): `createTrailSource(cap)` with `onLiveFix`, `onSimulated`, `onBackToLive`; and `attachHead(points, head, maxGap)`.
- `apps/web/src/orbit/trailSource.test.ts` (new): cases below.
- `apps/web/src/main.ts`: use the trail source in `onIss`, `simulateIss` and `onClockChange`.
- `apps/web/src/scene/paths.ts`: use `attachHead` in the ribbon update instead of always dropping the last point and adding the head.

## Out of scope
- Splitting the live trail into separate pieces at every gap (the safety net only stops the join to the marker; a gap between two stored live points stays as today).
- Any change to F028's clock or F029's taper.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/trailSource.test.ts`
- **Cases:**
  - [x] **Regression:** after `onSimulated([a, b, c])`, `onLiveFix(d, false)` returns `null` (the simulated trail is not replaced). Fails against today's behaviour, where every live fix replaces the trail.
  - [x] `onLiveFix(d, true)` returns the live history ending in `d`.
  - [x] Live fixes received while not live are kept: `onLiveFix(p1, false)`, `onLiveFix(p2, false)`, then `onBackToLive()` returns a history ending `[..., p1, p2]`.
  - [x] The live history is capped: with `cap = 3`, four live fixes leave the last three.
  - [x] `attachHead([[1, 0, 0], [1, 0, -0.01]], [1, 0, -0.012], 0.1)` gives `[[1, 0, 0], [1, 0, -0.012]]` (close head replaces the newest point).
  - [x] **Regression:** `attachHead([[1, 0, 0], [1, 0, -0.01]], [-1, 0, 0], 0.1)` gives the two points unchanged (far head is not joined).
  - [x] `attachHead([], [1, 0, 0], 0.1)` gives `[]`; `attachHead([[1, 0, 0]], [1, 0, -0.01], 0.1)` gives `[[1, 0, -0.01]]`.
- **Red first:** the two regression cases.
- **Visual check:** the acceptance criteria above, at each speed, and after hiding the tab.

## Implementation ideas (optional)
- `createTrail` in `apps/web/src/orbit/trail.ts` already keeps a capped history; the trail source can wrap it.
- Plain `[x, y, z]` arrays keep the module free of three.js, like `taper.ts`.

## Open questions and dependencies
- None blocking. Depends on F007 (trail), F028 (app clock) and F029 (ribbon).

## Implementation notes (2026-12-05)
- Red was "module not found": the faulty behaviour lived in untested wiring in `main.ts`, so the regression tests run against the new pure module that `main.ts` now uses.
- `paths.setTrail` now takes plain `[x, y, z]` arrays (the trail source's type); the predicted orbit still takes vectors.
- Unticked acceptance criteria are visual: check them in the browser.
