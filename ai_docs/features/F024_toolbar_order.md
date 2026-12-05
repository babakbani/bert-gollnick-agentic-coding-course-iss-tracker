# F024: Toolbar order: Spacewalk next to ISS, Astronauts last

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F011, F013, F019

## Goal
The layer toggles are grouped by what they show: the ISS and its spacewalker sit side by side at the start, and Astronauts, which opens the crew list rather than drawing anything on the globe, moves to the far right.

## User story
As a visitor, I want the ISS and Spacewalk toggles next to each other so that it is obvious they belong together, and the crew list toggle out of the way at the end.

## Current behaviour
`apps/web/src/ui/toolbar.ts` creates one button per key in the order of `LAYER_KEYS` in `apps/web/src/layers.ts`: ISS, Astronauts, Orbit, Day/night, Spacewalk, Debris, Satellites (plus the satellite group picker right after it), Sky, Altitude. The spacewalker is drawn only when both ISS and Spacewalk are on (`spacewalk.group.visible = shown.spacewalk && shown.iss` in `apps/web/src/main.ts`).

## Requirements
- New order: **ISS, Spacewalk, Orbit, Day/night, Debris, Satellites** (with its group picker right after it), **Sky, Altitude, Astronauts**.
- The Spacewalk label becomes **"Spacewalker"** (decided 2026-12-05); the storage key stays `spacewalk`, so saved choices still load.
- Behaviour is unchanged: the spacewalker shows when both ISS and Spacewalk are on; Spacewalk alone shows nothing.
- Saved choices (`localStorage`, F011 and F019) keep working: they are stored by key, not by position.
- The tab order follows the visual order (the buttons are created in that order).
- On phones (F019) the toolbar row scrolls sideways, so Astronauts is the last item at the end of the row.

## Acceptance criteria
- [ ] The toolbar reads ISS, Spacewalker, Orbit, Day/night, Debris, Satellites, Sky, Altitude, Astronauts from left to right.
- [ ] With ISS and Spacewalk on, the ISS marker and the spacewalker both show; turning ISS off hides both.
- [ ] Choices saved before this change load unchanged after it.
- [ ] Pressing Tab moves through the buttons in the same order.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/layers.ts`: reorder `LAYER_KEYS` (and `LayerKey`, `LAYER_LABELS`, `DEFAULT_LAYERS` in the same order for readability).
- `apps/web/src/layers.test.ts`: the order case below.

## Out of scope
- Grouping buttons with separators or dropdowns.
- Making Spacewalk independent of ISS.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] `LAYER_KEYS` equals `["iss", "spacewalk", "orbits", "dayNight", "debris", "satellites", "sky", "altitude", "astronauts"]`.
  - [x] `LAYER_KEYS[1]` is `"spacewalk"` (right after `"iss"`) and the last key is `"astronauts"`.
  - [x] `LAYER_LABELS.spacewalk` is `"Spacewalker"`.
  - [x] Regression: a saved state `{ "astronauts": false, "spacewalk": true }` still loads with `astronauts` false and `spacewalk` true.
- **Red first:** the `LAYER_KEYS` order case.
- **Visual check:** the toolbar on desktop and on a phone-sized window.

## Implementation ideas (optional)
Only the array order matters to the toolbar; `toolbar.ts` needs no change.

## Open questions and dependencies
- Decided: the label is "Spacewalker".

## Implementation notes (2026-12-05)
- F027 later added Time zones right after Day/night; the F024 order test was extended with `timeZones` (no other change).
- Unticked acceptance criteria are visual: check them in the browser.
