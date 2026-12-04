# F008: Camera controls

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F004

## Goal
The user can move the camera with the mouse and the keyboard, follow the ISS, and reset the view, so they can explore the globe comfortably.

## User story
As a visitor, I want to rotate, zoom and follow the ISS with mouse or keys so that I can look at it from any angle.

## Current behaviour
`apps/web/src/scene/createScene.ts` creates `OrbitControls` with damping. Mouse drag rotates and the wheel zooms. There are no zoom limits, no keyboard controls, no follow mode and no reset.

## Requirements
- Mouse: drag to orbit, wheel or pinch to zoom (OrbitControls).
- Zoom is clamped: minimum camera distance 1.3 R, maximum 10 R.
- Keys: Left/Right or A/D orbit horizontally, Up/Down or W/S orbit vertically, `+`/`=` zoom in, `-` zoom out, `F` toggles follow-the-ISS, `R` resets to the default view.
- Follow mode keeps the ISS in the centre of the view and moves the camera with it; any manual drag ends follow mode.
- Keys are ignored while focus is in a text input.
- A short controls hint is shown on screen.

## Acceptance criteria
- [ ] Each listed key performs its action.
- [x] Zooming never goes closer than 1.3 R or further than 10 R.
- [ ] `F` keeps the ISS centred as it moves; dragging stops following.
- [ ] `R` returns the camera to its starting position.

## Affected files
- `apps/web/src/controls.ts` (new): `keyToAction(key)` map and `applyAction(action, target)` against a small controls interface.
- `apps/web/src/controls.test.ts` (new).
- `apps/web/src/scene/createScene.ts`: set `minDistance`/`maxDistance`, expose the controls.
- `apps/web/src/main.ts`: keyboard listener and follow mode.
- `apps/web/index.html`, `apps/web/src/style.css`: controls hint.

## Out of scope
- Touch gestures beyond what OrbitControls gives.
- Camera animation between views.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/controls.test.ts`
- **Cases:**
  - [x] `keyToAction("ArrowLeft")` and `keyToAction("a")` both give `orbitLeft`.
  - [x] `keyToAction("+")` and `keyToAction("=")` give `zoomIn`; `"-"` gives `zoomOut`.
  - [x] `keyToAction("f")` gives `toggleFollow`; `"r"` gives `reset`; `"q"` gives `null`.
  - [x] `applyAction("zoomIn", target)` calls the target's `dolly` with a factor below 1; `zoomOut` above 1 (fake target with `vi.fn()`).
  - [x] `clampDistance(0.5, 1.3, 10)` is 1.3; `clampDistance(50, 1.3, 10)` is 10; `clampDistance(4, 1.3, 10)` is 4.
  - [x] A keydown whose target is an `<input>` is ignored.
- **Red first:** the key map and `clampDistance` tests.
- **Visual check:** follow mode in the browser.

## Implementation ideas (optional)
Keep `controls.ts` free of three.js: it maps keys to action names and calls methods on a narrow interface, so tests can pass a fake. Follow mode sets `controls.target` towards the marker each frame.

## Open questions and dependencies
- Depends on F004 for follow mode.

## Implementation notes
- Follow mode points the camera from the Earth's centre through the marker; any mouse drag ends it.
- Visual checks: each key, follow mode, reset.
