# F047: Smooth motion at high speed

**Status:** Implemented (2026-12-12)
**Created:** 2026-12-12
**Related specs:** F009, F015, F016, F017, F018, F020, F028, F031, F037, F038, F045, F046

## Goal
With every layer on and time running at 60x, 600x or 3600x, the Sun, Moon, planets, the day/night lighting and the satellite and debris dots glide smoothly instead of jumping several times a second. The sky and Sun are simply updated every frame. For the dots, the worker keeps its accurate orbit maths but works out their positions a little ahead, and the graphics card blends each dot between two of those positions on every frame.

## User story
As a visitor speeding up time, I want everything in the scene to move smoothly so that I can follow the orbits and the turning sky without the view stuttering.

## Current behaviour
Reported 2026-12-12: with all layers on at 3600x, the planets and dots redraw in jittery jumps.

Steps to reproduce: turn on Sky, Satellites (All active) and Debris, choose 3600x and watch the Moon, the planets and the dots near the edge of the globe.
- **Expected:** they move smoothly, like the turning view.
- **Actual:** they jump about 10 times a second while the camera turns smoothly every frame (F028).

Why:
- **Sky and Sun:** `main.ts` (the `view.onFrame` handler at about line 571) calls `updateSun()` and `updateSky()` at most every 100 ms while `clock.rate > 1` (`lastFastUpdate`). At 3600x, 100 ms is 6 simulated minutes, so the Sun direction, the twilight band (F046), the Moon and the planets jump about 1.5 degrees at a time.
- **Satellites and debris:** `createObjectLayer` in `apps/web/src/data/objectLayer.ts` asks the worker (`apps/web/src/orbit/satWorker.ts`, `propagateBatch` in `apps/web/src/orbit/batch.ts`) for new positions at most every 100 ms when fast (`FAST_TICK_MS`) and every second otherwise (`TICK_MS`). Between replies the dots stand still. At 3600x a low orbit object moves about 23 degrees along its orbit between two replies.
- **Points:** `createObjectPoints` in `apps/web/src/scene/objectPoints.ts` draws one `position` attribute, replaced whole by `update` or changed in place by `move` (the F045 drop-in).
- **Hover:** `pick()` in `main.ts` reads the drawn positions through `layer.drawn()` to find the dot under the pointer (F017).
- The ISS marker is already placed every frame (`simulatedFix`) and is not part of this spec.

## Requirements

### 1. Sky and Sun every frame while time is sped up
- While `clock.rate > 1`, `updateSun()` and `updateSky()` run on every frame instead of every 100 ms. At 1x they keep their current once-a-minute timers.
- `updateSky()` still does no work while the Sky layer is off (F018).

### 2. Satellites and debris blended between keyframes
- **Keyframes:** the worker returns positions for a requested simulated time, as today (`propagateBatch`, SGP4 via `satellite.js`). The layer keeps two keyframes, A at time `tA` and B at time `tB`, with the same objects in the same order.
- **Blend every frame:** each frame, the fraction `f = blendFraction(simNow, tA, tB)` is passed to the dots as one uniform. A vertex shader places each dot between its A and B positions **along the curve**: the direction is turned from A towards B (spherical interpolation) and the distance from the Earth's centre goes linearly from A's to B's. A straight line would cut inside the orbit, as the trail did before F031.
- **Staying ahead:** as soon as B arrives, the layer asks the worker for the next keyframe at `tB + keyframeSpanMs(rate)`. When the app clock passes `tB` and that keyframe is there, B becomes A and the new one becomes B.
- **Keyframe spacing** (`keyframeSpanMs(rate)`): 1 second of simulated time at 1x, otherwise `rate` times 100 ms (6 s at 60x, 60 s at 600x, 360 s at 3600x). The worker does not run more often than today: at most once a second at 1x and 10 times a second when fast.
- **Worker late:** if the clock passes `tB` before the next keyframe arrives, the dots wait at B (`f` stays 1) and never jump backwards.
- **Time jumps:** when the speed changes, the "Live" button is pressed, or the clock is otherwise outside `[tA, tB + span]`, the layer starts again: it asks for keyframes at `simNow` and `simNow + span` together, and keeps showing the old dots until both are back.
- **Objects change:** when a new group is loaded or the debris cloud is changed (F037, `refilter`), the first pair of keyframes for the new objects is requested together, so A and B always belong to the same objects. Sizes (F020) and colours (F037, F038) stay per object as today.
- **Drop-in (F045):** still works. While the dots drop in, the drop-in radius applies to the blended position.
- **Hover (F017):** `layer.drawn()` returns the positions the dots are drawn at now, worked out on the CPU with the same blend only when it is asked for (when the pointer moves), so the card belongs to the dot under the pointer.
- **Pure logic in a pure module** `apps/web/src/orbit/keyframes.ts` (no three.js imports): `keyframeSpanMs`, `blendFraction`, `slerpPoint` and the decision of when to ask for a keyframe (`nextKeyframeRequest`). The GLSL in `objectPoints.ts` follows `slerpPoint`.

### Shared
- **No change at 1x that you can see,** other than the dots now moving continuously instead of once a second.
- **No new dependencies.**

## Acceptance criteria
- [x] At 3600x with Sky on, the Sun, Moon and planets move smoothly with the turning view, with no visible jumps.
- [ ] At 3600x the day/night lighting and the F046 twilight band and city lights move smoothly.
- [x] At 3600x with Satellites (All active) and Debris on, the dots glide along their orbits with no visible jumps, on a desktop browser.
- [ ] At 60x and 600x the same holds.
- [ ] Switching speed (1x, 60x, 600x, 3600x, Live) never makes the dots jump backwards or flash.
- [ ] Changing the satellite group or the debris cloud still works, and its dots never mix with the previous group's dots.
- [ ] Debris still drops in from space when the layer is turned on (F045).
- [ ] Hovering a dot at 3600x shows the card of the dot under the pointer.
- [x] No console errors, and the frame rate with all layers on at 3600x is not lower than before.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/keyframes.ts` (new): `keyframeSpanMs(rate)`, `blendFraction(simNow, tA, tB)`, `slerpPoint(a, b, f, out?)` and `nextKeyframeRequest(state, simNow, rate)`.
- `apps/web/src/orbit/keyframes.test.ts` (new): unit tests for the module above.
- `apps/web/src/orbit/satWorker.ts`: answer a request for one or two times (for the start pair), keeping `loadId` so old replies are ignored.
- `apps/web/src/data/objectLayer.ts`: keep keyframes A and B, ask for the next one ahead, pass the blend fraction each frame (from `step`, which `main.ts` already calls every frame for debris; add the same for satellites), compute `drawn()` on demand.
- `apps/web/src/scene/objectPoints.ts`: a second position attribute for B and a `uBlend` uniform; the vertex shader blends along the curve. Works together with the per-dot size (F020) and colour (F037) options.
- `apps/web/src/scene/objectPoints.test.ts`: the points have a B attribute and a blend uniform; `update` sets both keyframes.
- `apps/web/src/main.ts`: `updateSun()` and `updateSky()` every frame while `clock.rate > 1`; call `satellites.step` every frame.

## Out of scope
- Computing the orbits themselves on the graphics card (orbit elements in the shader). Kept as a later option if keyframes are not enough.
- The ISS marker, its trail and the predicted orbit (already per frame, F007, F029, F041).
- Keeping the hover highlight on its dot while time runs (today it updates when the pointer moves); see open questions.
- Changing SGP4, `propagateBatch` or the display radius (F021).

## Tests
- **Level:** unit (pure keyframe logic, the points object); visual checks in the browser.
- **Runner and location:** Vitest, `apps/web/src/orbit/keyframes.test.ts` and `apps/web/src/scene/objectPoints.test.ts`.
- **Cases in `keyframes.test.ts`:**
  - [x] `keyframeSpanMs(1)` is 1000, `keyframeSpanMs(60)` is 6000, `keyframeSpanMs(600)` is 60000 and `keyframeSpanMs(3600)` is 360000.
  - [x] `blendFraction(1000, 1000, 2000)` is 0, `blendFraction(1500, 1000, 2000)` is 0.5 and `blendFraction(2000, 1000, 2000)` is 1.
  - [x] Edge case: `blendFraction(2500, 1000, 2000)` (worker late) is 1, and `blendFraction(500, 1000, 2000)` is 0: never outside 0 to 1.
  - [x] Edge case: `blendFraction(1000, 1000, 1000)` (both keyframes at the same time) is 1, not NaN.
  - [x] `slerpPoint([2, 0, 0], [0, 0, -2], 0.5)` is about `[1.4142, 0, -1.4142]` (within 0.0001): halfway along the curve, still 2 from the centre, not the straight-line midpoint `[1, 0, -1]`.
  - [x] `slerpPoint([1, 0, 0], [0, 2, 0], 0.5)` has length 1.5 (within 0.0001): the distance from the centre goes linearly.
  - [x] `slerpPoint(a, b, 0)` is `a` and `slerpPoint(a, b, 1)` is `b`, for `a = [1.1, 0.2, -0.3]` and `b = [0.9, 0.5, -0.4]`, within 0.0001.
  - [x] Edge case: `slerpPoint([1, 0, 0], [1, 0, 0], 0.3)` is `[1, 0, 0]` (same point, no division by zero).
  - [x] Accuracy: for the ISS TLE already used in `orbit/batch.test.ts`, the position blended halfway between `propagateBatch` at the reference time and 6 minutes later is within 0.01 scene units of `propagateBatch` 3 minutes later (the 3600x case).
  - [x] `nextKeyframeRequest`: with keyframes at 0 and 360000 ms and nothing pending at 3600x, it asks for 720000.
  - [x] `nextKeyframeRequest`: with a request already pending, it asks for nothing.
  - [x] `nextKeyframeRequest`: with keyframes at 0 and 360000 and the clock at 5,000,000 (a jump forward), it asks for a fresh pair at 5,000,000 and 5,360,000.
  - [x] `nextKeyframeRequest`: with the clock before `tA` (a jump back, for example "Live" after running ahead), it asks for a fresh pair.
- **Cases in `objectPoints.test.ts`:**
  - [x] After `update(a, b, count)`, the geometry has `position` equal to `a` and a second attribute equal to `b`, and the draw range is `count`.
  - [x] `setBlend(0.25)` sets the material's blend uniform to 0.25.
  - [x] Existing size (F020) and colour (F037) options still set their attributes (regression).
- **Red first:** all `keyframes.test.ts` cases and the new `objectPoints.test.ts` cases, shown failing before any implementation.
- **Visual checks (manual):** the reproduction steps above at 60x, 600x and 3600x; switching speeds and Live; changing groups and debris clouds while fast; the drop-in; hovering while fast; the frame rate before and after with all layers on.

## Implementation ideas (optional)
- Vertex shader: `vec3 a = position; vec3 b = positionNext; float ra = length(a), rb = length(b); vec3 ua = a / ra, ub = b / rb; float w = acos(clamp(dot(ua, ub), -1.0, 1.0));` then, if `w` is small, `mix` the directions, else `(sin((1.0 - f) * w) * ua + sin(f * w) * ub) / sin(w)`, times `mix(ra, rb, f)`.
- Points that only one keyframe has (an object that failed to propagate at one of the two times) can be dropped from the pair by the worker, using the `indices` it already returns, so A and B line up.
- The drop-in (F045) can keep writing both attributes for its 3 seconds, or pass its radius scale as a third attribute; either is fine.
- `drawn()` can cache the blended positions for the current frame so hovering several times in one frame does the work once.

## Implementation notes (2026-12-12)
- **Files:** `orbit/keyframes.ts` and `orbit/keyframes.test.ts` (new); `orbit/satWorker.ts` (answers one or two times, with a request id); `data/objectLayer.ts` (keyframes A, B and the queued next one, requests from `step` every frame, `drawn()` blended on demand); `scene/objectPoints.ts` and its test (`positionNext` attribute, `uBlend` uniform, curved blend in the vertex shader); `main.ts` (Sun and sky every frame while sped up, `satellites.step` every frame, `rate` instead of `fast` for both layers).
- **Small differences from the spec:** the points method is `updateKeyframes(a, b, count, sizes?, colors?)`, so the existing `update(positions, count, ...)` (used by the hover highlight and existing tests) stays and now sets both keyframes. `alignKeyframes` (keeping only objects both keyframes have) lives in `keyframes.ts` with its own test, instead of in the worker, so `propagateBatch` is unchanged.
- **Drop-in (F045):** while dropping, the dots get copies of the keyframes and the blended, scaled positions are written to both; at the end the real keyframes go back to the graphics card.
- **Checked** (headless Chromium, software WebGL, all layers on with All active satellites and All debris at 3600x): dots, sky and lighting render, no console errors or warnings. Frame rate compared with the F046 build in the same setup: 8.3 and 11 frames a second before, 9.7 and 10 after (software rendering, so only useful as a comparison).
- **Confirmed by the user in a real browser (2026-12-12):** satellites, debris and the planets move fluidly at high speed.

## Manual checks still open
One check per unticked acceptance criterion, in a desktop browser at http://localhost:8081. Start each one with Satellites (group All active), Debris (All debris) and Sky on, and the Graphics menu at Full. Tick the acceptance criterion when its check passes.

1. **Lighting at 3600x.** Choose 3600x and watch the day/night line for 10 seconds. Expected: the night side, the orange twilight band and the city lights sweep across the globe smoothly, without stepping.
2. **60x and 600x.** Choose 60x, watch the dots near the edge of the globe and the Moon for 10 seconds; repeat at 600x. Expected: smooth motion at both speeds, like at 3600x.
3. **Switching speeds.** Click through 1x, 60x, 600x, 3600x, then 600x, then Live, about 2 seconds apart, watching the dots. Expected: the dots never jump backwards along their orbits, never vanish and come back, and never flash. After Live they settle at today's real positions.
4. **Changing groups while fast.** At 3600x, change the satellite group to GPS, then Starlink, then back to All active; change the debris cloud a few times. Expected: each change replaces the dots in place, the new dots keep moving smoothly, and no dots of the previous group are left behind.
5. **Drop-in.** At 1x and again at 3600x, turn Debris off and on. Expected: the debris rains in from space, bounces and settles in about 3 seconds (F045), then moves smoothly. With reduced motion turned on in the operating system, the dots appear in place without the drop.
6. **Hover while fast.** At 3600x, rest the pointer on a single satellite dot, then move it slightly onto another. Expected: the card names the dot under the pointer (its altitude matches where it is drawn). The highlight staying behind while the dot moves on is known (see open questions), not a failure.

## Open questions and dependencies
- Should the hover highlight (and the card) follow its dot while time runs fast? Today it stays where the dot was when the pointer last moved. Suggested as a small follow-up spec.
- If keyframes are still not smooth enough on slow devices, the next step is computing the orbits on the graphics card (see Out of scope).
