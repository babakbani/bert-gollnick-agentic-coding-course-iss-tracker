# F045: Debris drops in from space and bounces into place

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F015, F017, F020, F021, F022, F028, F037

## Goal
Turning on Debris is a small show: the pieces rain in from space, bounce a few times at their own orbit height and settle. It draws attention to how many there are, and makes a good moment in a demo.

## User story
As the person giving a demo, I want the debris to drop in and bounce into place so that the audience sees the cloud build up around the Earth.

## Current behaviour
- Turning on Debris shows all dots (about 2,700) at once, as soon as the first positions arrive from the worker (`apps/web/src/data/objectLayer.ts`).
- Choosing another cloud in the debris menu (F037) replaces the dots at once (`refilter`).
- Positions arrive once a second, or up to 10 times a second while time is sped up (F028). Nothing moves the dots in between.
- `applyLayers` in `apps/web/src/main.ts` calls `debris.show('debris')` whenever any layer is switched, also when Debris was already on.

## Requirements
- **Movement (decided 2026-12-08: drop in and bounce):** each piece starts 1.5 Earth radii above its place on screen and falls straight towards the Earth's centre. At its own orbit height it bounces outwards three times, each time lower, and then stays. It never goes below its orbit.
- **Bounce height (pure):** `dropHeight(t)` in a new `apps/web/src/scene/dropIn.ts` gives the height left, from 1 to 0, at `t` seconds after the piece started:

| Part | From | To | Height |
|---|---|---|---|
| Fall | 0 s | 0.8 s | 1 to 0, faster and faster |
| Bounce 1 | 0.8 s | 1.6 s | up to 0.25 |
| Bounce 2 | 1.6 s | 2.0 s | up to 0.0625 |
| Bounce 3 | 2.0 s | 2.2 s | up to 0.015625 |
| At rest | 2.2 s | | 0 |

- **Like rain (decided: about 3 s):** each piece starts 0 to 0.8 s after the first, spread evenly. `dropDelay(noradId)` is `((noradId * 0.618034) mod 1) * 0.8`, so a piece always has the same delay. Everything is at rest after 3 s.
- **Before its start** a piece is not visible.
- **Combined (pure):** `dropRadius(radius, sinceStart, noradId)` gives the distance from the Earth's centre to draw a piece at, or `null` while it is not visible yet. After 3 s it is exactly `radius`.
- **When it plays (changed 2026-12-08, after trying it):** only when Debris goes from off to on, including when the app starts with Debris on. It starts with the first positions, so no time is lost while loading. It does not play when another layer is switched, or when the data is refreshed every 2 hours.
- **Choosing another cloud** while Debris is on changes the dots in place, without the animation: deselected pieces disappear, newly selected ones appear in their orbits, and pieces in both choices stay where they are.
- **Interruptions:** choosing another cloud during the animation lets it finish with the new pieces; it does not start again. Turning Debris off stops it.
- **Real time:** the animation takes 3 s at every time speed. New positions that arrive meanwhile are used, so the pieces land where they belong.
- **No wrong cards:** debris cannot be hovered during the animation, because the card would show a wrong "Now ... km" (F021). Satellites can.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, debris appears at once, as today.
- **Speed:** debris stays one draw call. The dots' positions are changed in place, and only while the animation runs.

## Acceptance criteria
- [ ] Turning on Debris makes the pieces rain in, bounce three times, each time lower, and settle within about 3 seconds.
- [x] With Debris on, choosing another cloud switches the dots in place, without the animation.
- [ ] No dots flash at their final place before the animation starts.
- [x] Switching another layer, for example Sky, while Debris is on does not play it again.
- [x] After the animation, the dots are exactly where they would be without it, and hovering shows the right card.
- [x] No debris card appears during the animation.
- [ ] It looks the same at 1x and 600x, and runs smoothly on a phone.
- [x] With reduced motion on, debris appears at once.
- [x] Satellites still appear at once.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/scene/dropIn.ts` (new, pure): `DROP_SECONDS` (3), `dropHeight`, `dropDelay`, `dropRadius`.
- `apps/web/src/scene/dropIn.test.ts` (new): cases below.
- `apps/web/src/scene/objectPoints.ts`: change positions in place.
- `apps/web/src/scene/objectPoints.test.ts`: the case below.
- `apps/web/src/data/objectLayer.ts`: an optional `dropIn` setting, the start of the animation, a step per frame, and whether it is running.
- `apps/web/src/main.ts`: turn it on for debris, call the step every frame, and skip debris in `pick` while it runs.

## Out of scope
- The same animation for satellites.
- An animation when debris is turned off.
- Sound, trails or sparks, or pieces that hit each other.
- A setting for the height, speed or number of bounces.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/scene/dropIn.test.ts`, `apps/web/src/scene/objectPoints.test.ts`
- **Cases** (within 0.000001, worked out by hand):
  - [x] **Fall:** `dropHeight(0)` is `1`, `dropHeight(0.4)` is `0.75`, `dropHeight(0.8)` is `0`.
  - [x] **Bounces:** `dropHeight(1.2)` is `0.25`, `dropHeight(1.6)` is `0`, `dropHeight(1.8)` is `0.0625`, `dropHeight(2.1)` is `0.015625`.
  - [x] **At rest:** `dropHeight(2.2)` and `dropHeight(10)` are `0`.
  - [x] **Never below the orbit:** for every 0.01 s from 0 to 3, `dropHeight` is between 0 and 1.
  - [x] `dropDelay(30000)` is `0.016`, `dropDelay(30001)` is `0.510427`, `dropDelay(30002)` is `0.204854`.
  - [x] `dropRadius(1.6, 0, 30000)` is `null` (not started yet); `dropRadius(1.6, 0.416, 30000)` is `2.725` (1.6 + 1.5 x 0.75).
  - [x] **Exactly in place at the end:** `dropRadius(1.6, 3, 30000)`, `dropRadius(1.6, 3, 30001)` and `dropRadius(1.6, 3, 30002)` are exactly `1.6`.
  - [x] `createObjectPoints`: changing positions in place keeps the same `position` attribute object, and the new numbers are in it.
- **Red first:** all of the above.
- **Visual check:** a row of screenshots during the 3 seconds, at 1x and 600x, for all debris and for one cloud; then the acceptance criteria.

## Implementation ideas (optional)
- Keep the worker's positions as they arrived, and write the scaled ones to the drawn array: each point is multiplied by `dropRadius / radius`.
- A piece that is not visible yet can be drawn far outside the camera's range. The Earth's centre would not hide it when the Earth skin is off (F040).
- Creating a new position attribute for every frame would waste graphics memory, hence "in place".
- Checked with the live catalogue numbers: the delays spread the pieces evenly, 318 to 351 in each 0.1 s.

## Open questions and dependencies
- None. Decided (2026-12-08): drop in and bounce; like rain in about 3 s; only when Debris is turned on (first also when another cloud was chosen, changed the same day after trying it).
- Depends on F015 (debris layer), F028 (position updates) and F037 (cloud menu).

## Implementation notes (2026-12-08)
- Checked in headless Chrome with live data, nine screenshots per run over 2.7 s: all debris at 1x and at 600x rain in and settle. Switching Sky on does not play it again.
- Hovering at random during the animation showed no card in 162 frames (60 per second). Afterwards the cards showed the right heights, for example Iridium 33 debris with an orbit of 729 to 743 km and "Now 738 km". With reduced motion the debris can be hovered straight away.
- If Debris is turned off and on within a second, new positions are requested at once, so the animation does not have to wait for the next regular update.
- Still to check by eye: how the three bounces look in motion, that nothing flashes at the start, and a phone. Those criteria are not ticked.
