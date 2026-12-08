# F041: Trail stays attached to the ISS while time is sped up (bugfix)

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F007, F028, F029, F031

## Goal
While time is sped up, the orange trail is one continuous line that always ends at the ISS, and the dashed predicted orbit always starts there. Both move as smoothly as the ISS itself.

## User story
As a visitor speeding up time, I want the trail to be drawn continuously behind the ISS so that it looks like the path the station really leaves.

## Current behaviour
**Steps to reproduce:** turn on Orbit and click 600x (user screenshot 2026-12-08).

**Expected:** the trail follows the ISS without a gap.

**Actual:** the trail stands still while the ISS flies ahead, then jumps to catch up, once a second. The dashed orbit starts behind the ISS.

**Cause:**
- The marker is calculated for every frame (`fallbackFix` in `apps/web/src/main.ts`). The trail and the prediction are calculated once per real second (`simulateIss`).
- Between two updates the ISS moves about 4 degrees of its orbit at 60x, 39 degrees at 600x and 230 degrees at 3600x.
- `attachHead` (F031) joins the trail to the marker only across a small gap (`MAX_HEAD_GAP`, 0.1), so that no straight line is drawn through the globe. At 600x the gap is soon larger.
- The trail is also drawn before `simulateIss` runs in the same frame, so it would be one frame late even if it were calculated for every frame.

## Requirements
- **One calculation, one moment (pure):** `simulatedOrbit(tle, date)` in `apps/web/src/orbit/simIss.ts` returns `{ now, trail, prediction }`: the ISS at `date`, the 90 minutes before it and the 92 minutes after it, one point every 30 s. The last trail point and the first prediction point are exactly `now`.
- **Every frame:** while the app clock is not live and Orbit is on, this is calculated once per frame, before the trail is drawn. The marker, the trail and the prediction all use that one result.
- **No needless work:** with Orbit off, only the marker's position is calculated. While the clock is live, nothing changes.
- **Text stays calm:** the info panel and the simulated time still update once a second.
- **F031 stays:** a far marker is still never joined with a straight line.

## Acceptance criteria
- [ ] At 60x, 600x and 3600x the trail is one continuous curve that ends at the ISS at every moment.
- [x] The dashed orbit starts at the ISS at every moment.
- [ ] The motion is smooth, also in the follow view (`F`) and the lock view (`L`).
- [x] Back to Live shows the live trail again, as before.
- [x] Turning Orbit off and on while time is sped up shows the right trail at once.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/simIss.ts`: `simulatedOrbit`.
- `apps/web/src/orbit/simIss.test.ts`: cases below.
- `apps/web/src/main.ts`: the marker's frame function uses it; `simulateIss` only updates the texts.
- `README.md`: the row about how often the sped-up ISS is updated.

## Out of scope
- The live trail (F007, F029) and its look.
- How often satellite and debris dots are updated (F028).
- The "last known position" notice, which comes from the live data service.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/simIss.test.ts`
- **Cases** (the TLE and the wheretheiss.at reference position from `propagate.test.ts`, Unix time 1796387446):
  - [x] **Regression:** the last trail point and the first prediction point equal `now`. Fails today, because the three are calculated separately, at different moments.
  - [x] `now` is within 0.5 degrees of latitude -0.689 and longitude 96.626, and within 5 km of altitude 418.
  - [x] The trail has 181 points (90 min, every 30 s, both ends) and the prediction 185 (92 min).
  - [x] **No jumps:** 10 simulated seconds later (one frame at 600x), `now` has moved less than 1 degree in latitude and in longitude, and the trail still ends at it.
  - [x] An invalid TLE throws, like `propagateAt`.
- **Red first:** all of the above.
- **Visual check:** 600x and 3600x, several screenshots at random moments.

## Implementation ideas (optional)
- `predictOrbit(tle, start, 182, 30)` from 90 minutes before `date` gives all 365 points in one go; point 180 is `now`.
- Measured with satellite.js in Node: about 0.8 ms for all points, out of about 16 ms per frame.

## Open questions and dependencies
- None. Depends on F028 (app clock), F029 (trail ribbon) and F031 (`attachHead`).
- The debris drop animation, earlier proposed as F041, becomes F042.

## Implementation notes (2026-12-08)
- Checked in headless Chrome: four screenshots each at 600x and 3600x, and one after turning Orbit off and on. The trail ends at the ISS in all nine. The frame rate stays at 60 per second at both speeds.
- Still to check by eye: 60x, and the follow (`F`) and lock (`L`) views while time is sped up. Those criteria are not ticked.
- Seen on the way, not changed: with the Earth skin off (F040) and Day/night on, part of the wireframe looks whitish when the Sun is behind the globe. The likely cause is the shine in the wireframe's material, which the first version of the project used too.
