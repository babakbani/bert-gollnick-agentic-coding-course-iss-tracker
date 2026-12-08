# F040: Earth skin toggle (wireframe globe)

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F001, F009, F011, F017, F019, F024, F027, F028, F034, F037

## Goal
A new "Earth skin" button in the toolbar switches the globe between today's Earth picture and the simple blue wireframe the project started with. In a demo, one click shows how the app began and what it became.

## User story
As the person giving a demo, I want to take the skin off the Earth and put it back so that I can show the first version of the project next to the finished one.

## Current behaviour
- `createScene` in `apps/web/src/scene/createScene.ts` always shows the Earth with the Blue Marble picture (F001), or a plain blue globe while the picture loads or when it fails.
- The very first version (commit `cd29550`) showed a wireframe instead: `SphereGeometry(1, 64, 64)` with `MeshStandardMaterial({ color: 0x2563eb, wireframe: true })`. F001 replaced it.
- The toolbar layers (F011) are listed in `apps/web/src/layers.ts`. Their on or off state is saved in `localStorage` under `iss-tracker.layers`.

## Requirements
- **New layer** `earthSkin`, labelled "Earth skin", in the toolbar between Orbit and Day/night.
- **On whenever the app starts** (decided 2026-12-08): every page load starts with the skin on, also when it was off before a reload. Unlike the other layers, a saved "off" is ignored.
- **On:** the Earth looks exactly as today.
- **Off:** the Earth picture is hidden and a wireframe globe takes its place, with the same shape and blue (`0x2563eb`) as the first version, the same size as the Earth.
- **See-through:** like the original, the wireframe hides nothing behind it, apart from its own thin lines. Dots, orbit and time zone borders on the far side show through.
- **Hovering matches what is visible:** with the skin off, dots seen through the globe can be hovered too. With the skin on, dots behind the Earth cannot, as today.
- **Everything else keeps working:** the turning view (F028), the camera keys and all other layers do not change. Day/night also shades the wireframe. For the bare globe of the first version, the user turns the other layers off.
- **Instant switch:** no loading and no page reload. If the Earth picture finishes loading while the skin is off, the wireframe stays.
- **Phones:** the button is there too. It is not a heavy layer (F019).

## Acceptance criteria
- [x] The app starts with "Earth skin" on and the Earth looking as it does today.
- [x] Turning it off shows the blue wireframe, turning with the view; turning it on brings the Earth back at once.
- [x] After turning it off and reloading, the app starts with the skin on, and the other layers as they were left.
- [x] With the skin off, debris behind the globe is visible and can be hovered; with the skin on, it is hidden and cannot.
- [x] With every other layer off, only the wireframe globe and the stars are left in the scene.
- [ ] Reloading with a slow network and turning the skin off at once keeps the wireframe when the picture arrives.
- [x] With both pickers showing, the toolbar fits in a 1,424 px wide window. In a 1,280 px window it may scroll inside itself (F037).
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/layers.ts`: the `earthSkin` key, label and default; `loadLayers` always returns it as on.
- `apps/web/src/layers.test.ts`: cases below. Existing cases that list every layer get the new key; nothing else in them changes.
- `apps/web/src/scene/createScene.ts`: `createWireframeGlobe()`, added to the scene hidden, and `setEarthSkin(on)` on the scene handle.
- `apps/web/src/scene/createScene.test.ts`: the wireframe case below.
- `apps/web/src/main.ts`: `applyLayers` calls `view.setEarthSkin(shown.earthSkin)`; `pick` skips the "behind the Earth" check when the skin is off.

## Out of scope
- A "first version" mode that turns all other layers off with one click.
- An animation between the two looks.
- Other globe styles, or a choice of wireframe colour or detail.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/layers.test.ts`, `apps/web/src/scene/createScene.test.ts`
- **Cases:**
  - [x] `DEFAULT_LAYERS.earthSkin` is `true` and `LAYER_LABELS.earthSkin` is `'Earth skin'`.
  - [x] `LAYER_KEYS` is `['iss', 'spacewalk', 'orbits', 'earthSkin', 'dayNight', 'timeZones', 'debris', 'satellites', 'sky', 'altitude', 'astronauts']`.
  - [x] `toggleLayer(DEFAULT_LAYERS, 'earthSkin').earthSkin` is `false`.
  - [x] **Always on at the start:** with `{"earthSkin":false,"iss":false}` saved, `loadLayers` gives `earthSkin` `true` and `iss` `false`.
  - [x] Saved data from before this feature, `{"iss":true}`, loads with `earthSkin` `true`.
  - [x] `createWireframeGlobe()` has a material with `wireframe` `true` and colour `2563eb` (`getHexString()`), and a geometry with radius 1 and 64 x 64 segments.
- **Red first:** the order, "always on at the start" and wireframe cases.
- **Visual check:** the acceptance criteria above, with Day/night on and off, and at 440 x 956.

## Implementation ideas (optional)
- Keep two globes in the scene and switch their `visible` flags. The picture's load callback replaces only the Earth globe's material, so it cannot undo the wireframe.

## Open questions and dependencies
- None blocking. Decided (2026-12-08): the skin is on whenever the app starts.
- The name "Earth skin" comes from the request.
- The toolbar width builds on F037, which is built but not yet committed.
- The debris drop animation, earlier proposed as F040, becomes F041.

## Implementation notes (2026-12-08)
- `viewport.test.ts` also lists every layer, so it got the new key too.
- The check for the toolbar's own row (F034) now also looks at the "People in space" panel. F037's tighter spacing had let the toolbar stay on the title row at 1,424 px, where the panel covered the Astronauts button.
- Still to check by eye: turning the skin off while the Earth picture is loading. The two globes are separate, so the picture cannot replace the wireframe.
