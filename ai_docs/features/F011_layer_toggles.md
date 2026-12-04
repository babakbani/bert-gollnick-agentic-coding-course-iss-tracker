# F011: Layer toggle buttons

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F004, F007, F009, F010

## Goal
A row of buttons across the top lets the user show or hide parts of the view, so they can declutter the scene or focus on one thing.

## User story
As a visitor, I want to switch the ISS, the astronaut list, the orbit paths and the day/night shading on and off so that I can see just what interests me.

## Current behaviour
Every layer is always shown. There are no toggles.

## Requirements
- A toolbar centred across the top with four toggle buttons:
  1. **ISS**: shows or hides the ISS marker (F004).
  2. **Astronauts**: shows or hides the people-in-space panel (F010).
  3. **Orbit**: shows or hides the trail and the predicted orbit ring (F007).
  4. **Day/night**: on, the Earth is lit from the real Sun with a night side (F009); off, the whole Earth is evenly lit.
- All four start on.
- Each button shows its state (`aria-pressed`, and a filled vs outlined look) and works with the keyboard (native `<button>`).
- The choice is saved in `localStorage` and restored on the next visit; unreadable saved data falls back to all on.
- Hiding a layer only hides it: data keeps updating, so turning it back on shows current data at once.
- State logic is pure (no DOM, no three.js) so it can be unit tested.

## Acceptance criteria
- [ ] Clicking ISS hides the marker; clicking again shows it at the current position.
- [ ] Clicking Astronauts hides the crew panel.
- [ ] Clicking Orbit hides both the trail and the predicted ring.
- [ ] Clicking Day/night switches between sun shading and an evenly lit Earth.
- [ ] Reloading the page keeps the last choices.
- [ ] Buttons are reachable with Tab and toggled with Enter or Space.

## Affected files
- `apps/web/src/layers.ts` (new): `LayerKey`, `DEFAULT_LAYERS`, `toggleLayer()`, `loadLayers()`, `saveLayers()`, `lightingFor()`.
- `apps/web/src/layers.test.ts` (new).
- `apps/web/src/ui/toolbar.ts` (new): renders the buttons.
- `apps/web/src/main.ts`: apply layer state to the scene and panels.
- `apps/web/src/style.css`: toolbar styles.

## Out of scope
- Toggling the starfield, the info panel or the notice.
- Keyboard shortcuts for the toggles (F008 uses letter keys already).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] `DEFAULT_LAYERS` has all four layers on.
  - [x] `toggleLayer(DEFAULT_LAYERS, "iss")` turns only `iss` off and does not change the input object.
  - [x] Toggling twice returns to the original state.
  - [x] `saveLayers` then `loadLayers` with a fake storage round-trips the state.
  - [x] `loadLayers` with invalid JSON, or with no saved value, returns `DEFAULT_LAYERS`.
  - [x] `loadLayers` with a partial saved object fills the missing keys with defaults.
  - [x] `lightingFor(true)` has a sun intensity above 0 and a low ambient; `lightingFor(false)` has sun 0 and a higher ambient.
- **Red first:** all of the above.
- **Visual check:** each button in the browser.

## Implementation ideas (optional)
Keep one `layers` state object in `main.ts`; each toggle calls `toggleLayer`, saves it, and applies it (`marker.visible`, `paths.visible`, panel `hidden`, light intensities).

## Open questions and dependencies
- None. Built together with F004 to F010.

## Implementation notes
- Toolbar in `apps/web/src/ui/toolbar.ts`; state in `apps/web/src/layers.ts`; applied in `apps/web/src/main.ts` (`applyLayers`).
- Visual checks: every acceptance criterion above (click each button, reload, keyboard).
