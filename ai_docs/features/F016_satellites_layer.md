# F016: Satellites layer with group picker

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F011, F014, F015, F017

## Goal
A **Satellites** toolbar button shows active satellites as moving dots, with a picker to choose which group: the brightest, GPS, OneWeb, Starlink or all active satellites (about 15,800). Users can see constellations like Starlink wrap the planet.

## User story
As a visitor, I want to show a chosen group of satellites so that I can compare constellations and see how busy orbit is, without loading thousands of dots I did not ask for.

## Current behaviour
After F015, the debris layer exists, with `displayRadius`, `propagateBatch`, the satellite worker and the `objectPoints` layer. There is no satellites layer and no way to pick a group.

## Requirements
- A new layer key `satellites`, label "Satellites", **off by default**, saved with the other layers.
- A group picker (native `<select>`, labelled "Satellite group") next to the button, shown only while the layer is on. Options in this order: Brightest (155, default), GPS (32), OneWeb, Starlink, All active (about 15,800). The chosen group is saved.
- Dots use a satellites colour token (a soft blue), distinct from debris and the amber ISS accent.
- Reuses F015's worker, `propagateBatch`, `displayRadius` and `objectPoints`; positions update once per second.
- Switching groups replaces the dots (the old group's data is released), and refreshes follow the F014 2-hour rule.
- Satellites and debris can both be on at once; each is its own `Points` object.
- Loading and error states as in F015 ("Satellite data unavailable").

## Acceptance criteria
- [ ] Turning Satellites on shows the brightest satellites by default, moving.
- [ ] Picking Starlink shows the constellation's shells; picking GPS shows a sparse ring of dots far from the globe but on screen.
- [ ] "All active" shows about 15,800 dots and the camera still orbits smoothly on a laptop.
- [ ] The picker hides when the layer is off; layer and group survive a reload.
- [ ] Debris and satellites shown together use different colours.

## Affected files
- `apps/web/src/satelliteGroups.ts` (new) and `satelliteGroups.test.ts` (new): group list, labels, default, `loadGroup`/`saveGroup`.
- `apps/web/src/layers.ts`, `apps/web/src/layers.test.ts`: `satellites` key, default off.
- `apps/web/src/ui/toolbar.ts`: picker element after the Satellites button.
- `apps/web/src/main.ts`: second points layer, group switching.
- `apps/web/src/style.css`: `--satellite` colour token, picker style in the Quiet Glass look.

## Out of scope
- Hover identification (F017).
- Custom groups, search or filtering by country or operator.
- Drawing orbits for individual satellites.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/satelliteGroups.test.ts`, `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] `SATELLITE_GROUPS` lists `brightest`, `gps`, `oneweb`, `starlink`, `active` in that order, with `brightest` as the default.
  - [x] `saveGroup("starlink")` then `loadGroup()` with a fake storage returns `"starlink"`.
  - [x] `loadGroup()` with an unknown saved value (e.g. `"debris"` or `"nonsense"`) returns `"brightest"`.
  - [x] `DEFAULT_LAYERS.satellites` is `false`; an older saved state without it loads as `false`.
  - [x] Every group id in `SATELLITE_GROUPS` is in the F014 API allow-list (shared constant or a cross-check test).
- **Red first:** all of the above.
- **Visual checks:** each group, both layers together, frame rate with "All active".

## Implementation ideas (optional)
Run one worker per layer, or one worker holding both record sets; either way post a single transferable buffer per layer per second.

## Open questions and dependencies
- Depends on F014 and F015.
- Decided 2026-12-04: layer off by default, group "Brightest" when first turned on, no phone-specific confirmation.

## Implementation notes
- Groups and saved choice: `apps/web/src/satelliteGroups.ts`; picker added by `toolbar.addPicker` next to the Satellites button and hidden while the layer is off.
- The group list is pinned by tests on both sides (`apps/web/src/satelliteGroups.test.ts` and `services/api/tests/satellites.test.ts`).
- Visual checks still needed: switching groups (Starlink and All active are thousands of dots), and frame rate on your machine with All active on.
