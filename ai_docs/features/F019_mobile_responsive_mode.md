# F019: Mobile responsive mode

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F008, F011, F012, F015, F016, F018

## Goal
On a phone (target: iPhone 18 Pro Max, and every common iPhone and Android size down to 360 px wide), or when a desktop browser window is made small, the app switches to a compact mode: the graphics-heavy layers start off, the globe is framed to fit the narrow screen, and the renderer draws fewer pixels, so the app stays smooth and readable. The user can still turn any heavy layer on. Making the window large again restores the user's desktop choices.

## User story
As a visitor on a phone, I want the tracker to fit my screen and run smoothly, and still be able to switch on extra layers if I want them, so that I can follow the ISS without the page stuttering or the Earth being cut off.

## Current behaviour
(Checked against `main` at `896bcfa`, F001 to F018 implemented.)
- `apps/web/src/style.css` has a phone layout under `@media (max-width: 640px)` (F012) and a medium tweak under `@media (max-width: 1100px)`. Short landscape screens get the desktop layout.
- `apps/web/src/layers.ts` defines eight layers. `debris` (F015), `satellites` (F016) and `sky` (Sun, Moon and planets, F018) start off, but the user can turn them on at any size. Choices are saved in `localStorage` under `iss-tracker.layers`.
- `apps/web/src/main.ts` applies layers in one place: `debris.show()` / `debris.hide()`, `satellites.show(satGroup)` / `satellites.hide()`, `sky.group.visible = layers.sky`. The sky positions are recomputed every 60 s even when the layer is off.
- `apps/web/src/scene/createScene.ts` resizes the camera and renderer on `window` `resize`, with a fixed pixel ratio cap of 2. The camera starts at `DEFAULT_CAMERA_POSITION` `{ x: 4, y: 1, z: 0 }` (distance about 4.123) with a 45 degree vertical field of view; the `R` reset in `main.ts` goes back there. On a portrait phone the globe is cut off at the sides.
- `apps/web/index.html` has `width=device-width, initial-scale=1.0` but no `viewport-fit=cover`. `style.css` uses no `dvh` and no safe-area insets.

## Target sizes
CSS viewports, portrait (landscape swaps width and height):

| Device | Size | DPR |
|---|---|---|
| iPhone 16 Pro Max / 17 Pro Max / 18 Pro Max (target) | 440 x 956 | 3 |
| iPhone 17 / 16 Pro / 17 Pro / 18 Pro | 402 x 874 | 3 |
| iPhone SE (2nd and 3rd gen), smallest iPhone check | 375 x 667 | 2 |
| Samsung Galaxy S24 / S25 / S26 base, minimum safe floor | 360 x 780 | 3 |
| Samsung Galaxy S24+ / S25+ / S26+ and Ultra | 412 x 891 | 3.5 |
| Google Pixel 8 Pro / 9 Pro XL / 10 Pro XL, widest phone | 448 x 997 | 3 to 3.25 |

Breakpoint strategy: no horizontal scroll, clipping or overlap at 360 px; layout proportions designed for 390 to 412 px; checked up to 448 px; the compact rule ends at 640 px (tablets and unfolded foldables get the desktop layout).

## Requirements
- **Compact mode rule (pure):** `isCompact(width, height)` is true when the viewport width is 640 px or less, or its height is 500 px or less (any phone in landscape: the tallest phone above is 448 px wide). Uses CSS pixels (`window.innerWidth`, `window.innerHeight`).
- **Heavy layers:** `HEAVY_LAYERS` is `debris`, `satellites` and `sky`.
- **Defaults in compact mode:** heavy layers are off when compact mode starts, whatever the desktop choice is.
- **User override:** heavy layer buttons stay visible in compact mode. Turning one on in compact mode really turns it on (fetching, drawing, satellite group picker for `satellites`). This compact choice is stored separately from the desktop choice, under `iss-tracker.compactLayers` in `localStorage`, so a phone user who turns Satellites on keeps it on next visit, and the desktop choice is never overwritten by phone use.
- **State logic (pure):** `effectiveLayers(layers, compact, compactOn)` returns the layers to apply. `layers` is the saved choice (F011), `compactOn` the set of heavy layers the user turned on in compact mode. Not compact: `layers` unchanged. Compact: non-heavy layers from `layers`; each heavy layer on only if it is in `compactOn`. `toggleCompactLayer(compactOn, key)` adds or removes a heavy key and returns a new set. `loadCompactLayers` / `saveCompactLayers` round-trip it, ignoring unknown and non-heavy keys and falling back to an empty set on unreadable data.
- **Toggle routing:** in compact mode, clicking a heavy layer button updates `compactOn`; clicking any other button updates `layers` as today. Outside compact mode every button updates `layers` as today.
- **Hint line:** in compact mode, while at least one heavy layer is off, the toolbar shows a short muted line: "Heavy layers start off on small screens." It is announced politely (`aria-live="polite"`) only when it first appears.
- **Off means off:** a heavy layer off in compact mode stops its fetching and per-frame work, exactly as the user turning it off does today (`debris.hide()`, `satellites.hide()`, `sky.group.visible = false`). The 60 s sky update is skipped while `sky` is off.
- **Switching at runtime:** on `resize` and `orientationchange`, recompute `isCompact`, debounced by 150 ms so dragging a window edge does not flip layers on every frame. When the result changes, apply `effectiveLayers` and the toolbar state at once.
- **Globe framing (pure):** `defaultCameraDistance(aspect)` returns the distance at which a sphere of radius 1.15 (the Earth plus the ISS orbit with a small margin) fits both the width and the height of a 45 degree vertical field of view, never less than today's default (4.123) and never more than `MAX_DISTANCE` (10, `apps/web/src/controls.ts`). The start view and the `R` reset use it, along the direction of `DEFAULT_CAMERA_POSITION`. A resize reframes the camera only if the user has not orbited or zoomed since the last start or reset.
- **Renderer cost (pure):** `pixelRatioFor(devicePixelRatio, compact)` caps the pixel ratio at 2 normally and at 1.5 in compact mode. Applied at start and whenever compact mode changes.
- **Layout:** the phone CSS applies to `@media (max-width: 640px), (max-height: 500px)`. With 8 toolbar buttons plus the satellite picker, the toolbar wraps without overlap at 360 px. In landscape the info strip becomes a single row that may scroll sideways inside itself, so the globe keeps most of the height.
- **Safe areas:** `index.html` adds `viewport-fit=cover`; fixed panels keep clear of the notch, Dynamic Island, punch-hole camera and home indicator with `env(safe-area-inset-*)`.
- **Viewport height:** full-screen containers use `100dvh` with a `100vh` fallback, so the iOS Safari and Android Chrome address bars do not hide the bottom of the globe or the info strip.

## Acceptance criteria
- [ ] Desktop browser with Debris, Satellites and Sky on: narrowing the window to 640 px or less turns all three off; widening it again turns them back on.
- [ ] In compact mode, turning Satellites on shows satellites and the group picker; reloading in compact mode keeps it on; widening the window shows the desktop choice, which phone use did not change.
- [ ] While a heavy layer is off in compact mode, the network tab shows no requests for it.
- [ ] At 440 x 956 (iPhone 18 Pro Max), 402 x 874, 375 x 667 and 360 x 780 the whole globe is visible left to right at the start view and after `R`, and there is no horizontal page scroll, clipped text or overlapping button.
- [ ] At 956 x 440 (landscape) the compact layout applies and the info strip covers no more than a third of the screen height.
- [ ] Nothing sits under the notch, Dynamic Island or home indicator (iOS Simulator or a real device).
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/viewport.ts` (new): `isCompact`, `HEAVY_LAYERS`, `effectiveLayers`, `toggleCompactLayer`, `loadCompactLayers`, `saveCompactLayers`, `defaultCameraDistance`, `pixelRatioFor`. Pure, no DOM, no three.js.
- `apps/web/src/viewport.test.ts` (new).
- `apps/web/src/main.ts`: debounced `resize` / `orientationchange` listener, toggle routing, one `applyLayers` path using `effectiveLayers`, skip the sky update while off, use `defaultCameraDistance` for the start view and `R` reset.
- `apps/web/src/scene/createScene.ts`: use `pixelRatioFor`; let `main.ts` set the pixel ratio and camera distance after start.
- `apps/web/src/ui/toolbar.ts`: unchanged in the end; `main.ts` renders the effective state through the existing `render()`, and the note is its own `#compactNote` element in `index.html` (so the toolbar row can scroll sideways on phones without hiding it).
- `apps/web/src/style.css`: widened phone media query, 360 px toolbar wrap, landscape info strip, safe-area padding, `100dvh`.
- `apps/web/index.html`: `viewport-fit=cover`; `#compactNote` (`role="status"`, `aria-live="polite"`).

## Out of scope
- Switching layers off from measured frame rate (only screen size decides).
- Fewer stars, a lower resolution texture or a coarser globe mesh in compact mode.
- A separate tablet or foldable layout (600 to 768 px uses the desktop layout).
- Touch gestures beyond what OrbitControls gives (F008).

## Tests
- **Level:** unit (plus visual checks in device mode or on a device)
- **Runner and location:** Vitest, `apps/web/src/viewport.test.ts`
- **Cases:**
  - [x] `isCompact` is `true` for `(440, 956)`, `(402, 874)`, `(375, 667)`, `(360, 780)`, `(448, 997)` and the landscape `(956, 440)` and `(997, 448)`; `false` for `(1440, 900)` and `(768, 1024)` (iPad portrait).
  - [x] Edges: `isCompact(640, 900)` is `true`, `isCompact(641, 900)` is `false`, `isCompact(1024, 500)` is `true`, `isCompact(1024, 501)` is `false`.
  - [x] `HEAVY_LAYERS` is exactly `debris`, `satellites`, `sky`.
  - [x] `effectiveLayers(allOn, false, emptySet)` equals `allOn`.
  - [x] `effectiveLayers(allOn, true, emptySet)` has `debris`, `satellites`, `sky` off and the other five on; the input is not changed.
  - [x] `effectiveLayers(allOn, true, {satellites})` has only `satellites` on among the heavy layers.
  - [x] `effectiveLayers(DEFAULT_LAYERS, true, {sky})` has `sky` on even though the desktop choice has it off.
  - [x] `toggleCompactLayer({}, "debris")` gives `{debris}`; toggling twice gives `{}`; toggling `"iss"` returns the set unchanged.
  - [x] `saveCompactLayers` then `loadCompactLayers` with a fake storage round-trips `{satellites, sky}`; invalid JSON, no value, or `["iss", "bogus"]` load as an empty set.
  - [x] `defaultCameraDistance(16 / 9)` is `4.123` (within 0.01, today's default wins).
  - [x] `defaultCameraDistance(440 / 956)` is `6.14`, `defaultCameraDistance(360 / 780)` is `6.12`, `defaultCameraDistance(375 / 667)` is `5.07` (each within 0.02).
  - [x] `defaultCameraDistance(0.05)` is `10` (clamped to `MAX_DISTANCE`).
  - [x] `pixelRatioFor(3, true)` is `1.5`, `pixelRatioFor(3.5, false)` is `2`, `pixelRatioFor(1, true)` is `1`.
- **Red first:** all of the above, starting with `isCompact` and `effectiveLayers`.
- **Visual check:** `npm run dev`, then browser device mode at 440 x 956, 402 x 874, 375 x 667, 360 x 780 and 956 x 440; drag a desktop window across 640 px with Debris, Satellites and Sky on; watch the network tab.

## Implementation notes
- On phones the toolbar is one row that scrolls sideways inside itself (instead of wrapping), so 8 buttons plus the satellite picker never push into the note or the notice at 360 px.
- The CSS media query and `isCompact` share the same numbers (640 px wide, 500 px tall); a comment in `style.css` points to `viewport.ts`.
- Still to check by eye: every acceptance criterion except the last needs a browser in device mode or a real phone.

## Implementation ideas (optional)
- Horizontal half field of view for aspect `a` is `atan(tan(22.5°) * a)`. The sphere fits when `distance >= 1.15 / sin(half angle)`; check both half angles, take the larger, then clamp. The tests hard-code the results.
- Keep `layers` and `compactOn` as the two pieces of state in `main.ts` and derive the applied layers only through `effectiveLayers`, so the toggle and resize handlers cannot disagree.
- Track "camera moved by the user" with the OrbitControls `start` event and clear it on reset.

## Open questions and dependencies
- Decided: the note has no close button; it shows only while a heavy layer is off in compact mode.
- Depends on F011 (layers), F015, F016, F018 (heavy layers) and F012 (phone CSS), all on `main`.
