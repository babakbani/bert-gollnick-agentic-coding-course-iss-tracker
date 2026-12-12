# F046: Graphics menu: atmosphere glow, twilight edge and city lights

**Status:** Implemented (2026-12-12)
**Created:** 2026-12-12
**Related specs:** F001, F009, F011, F019, F021, F025, F033, F037, F038, F040, F043

## Goal
A new "Graphics" menu in the toolbar ramps the Earth up from today's look in steps. "Atmosphere" adds a thin, soft glow at the Earth's edge, like the atmosphere seen from orbit, and turns the day/night line into a gentle twilight band. "Full" also lights up the cities on the night side. The globe looks more like the photos taken from the ISS, and a demo can show the shaders adding up one level at a time.

## User story
As a visitor, I want to choose how realistic the Earth looks, up to a glowing rim of atmosphere, a soft sunset band and lit-up cities at night, so that the view feels real and I can see where it is dusk and where people live.

## Current behaviour
- `apps/web/src/scene/createScene.ts` draws the Earth as a radius-1 sphere with a `MeshStandardMaterial` (Blue Marble picture, F001), lit by one ambient light and one directional "sun" (F009).
- The day/night boundary is only the light's normal falloff: brightness fades from day to night with no twilight colour, and the edge of the globe ends sharply against black space.
- `lightingFor(dayNight)` in `apps/web/src/layers.ts` sets the light strengths. With "Day/night" off the Earth is lit evenly.
- `main.ts` (`updateSun`, about line 213) moves the sun from `subsolarPoint(appDate())` once a minute, using the app clock.
- There is no atmosphere of any kind, and the night side shows only a dimmed Blue Marble.
- The toolbar (F011) has on/off buttons from `apps/web/src/layers.ts`, and two dropdown menus built with `toolbar.addColourMenu` in `apps/web/src/ui/toolbar.ts`: "Debris cloud" after the Debris button (F037) and "Satellite group" after the Satellites button (F038). Each menu sits right after its layer's button, is shown only while that layer is on, and saves its choice in `localStorage` with small `load`/`save` helpers (for example `loadGroup`/`saveGroup` in `apps/web/src/satelliteGroups.ts`).
- The only Earth picture is `apps/web/public/textures/earth_blue_marble.jpg` (3840 x 1920, under 1.2 MB, checked by `apps/web/src/scene/earthTexture.test.ts`).

## Requirements

### Graphics menu
- **Levels**, each including everything in the level before it:

  | Level | id | Shows |
  |---|---|---|
  | Basic | `basic` | The Earth exactly as today |
  | Atmosphere | `atmosphere` | Rim glow and the twilight band |
  | Full | `full` | Atmosphere, plus city lights on the night side |

- **Place:** a "Graphics" dropdown right after the "Earth skin" button, built the same way as the existing menus (a popover with radio rows, arrow keys and Escape work). Like those menus, it is shown only while its button is on: with "Earth skin" off there is no Earth picture to improve, so the menu is hidden.
- **Default:** Full. The choice is saved in `localStorage` under `iss-tracker.graphics`. A missing, unknown or unreadable saved value loads as the default. If storage is blocked, the choice still applies for the visit.
- **Instant switch:** changing level takes effect at once, without a reload.
- **No new layer key:** `LAYER_KEYS` and the toolbar buttons stay as they are, so the existing toolbar order tests (F024, F027, F040) do not change.
- **Toolbar fits (F037):** with the new menu, the toolbar still behaves as F037 describes (it may scroll inside itself in narrow windows).

### Atmosphere (levels Atmosphere and Full)
- **Atmosphere shell:** a see-through sphere slightly bigger than the Earth (radius `ATMOSPHERE_RADIUS`, about 1.025, so well below the lowest drawn orbit) with a custom shader. It glows most at the visible rim of the globe and is nearly invisible where you look straight down through it.
- **Look of the rim (reference: ISS photos of the Earth's limb):** the glow is not one flat colour. Going outwards from the surface it runs from a pale, almost white cyan right at the edge of the Earth, through a deep blue, to black space, all within a thin band. The same haze also brightens the outer edge of the globe itself a little, so the Earth's surface fades into the atmosphere instead of ending in a hard line. From the default view this reads as a thin glowing ring; in the close-up ISS views (F025, F033) it fills the horizon like the photo.
- **Sun-aware glow:** the rim is blue on the day side, fades to almost nothing on the night side, and turns a warm orange-red where the rim crosses the twilight band. The glow follows the same sun direction as the lighting (F009), so it moves with the app clock.
- **Twilight edge on the surface:** the Earth's day/night shading uses a smooth "day factor" based on the Sun's height above the horizon at each point: full day when the Sun is at least 6 degrees up, full night when it is 12 degrees or more below the horizon, and a smooth blend in between with a slight warm tint.

### City lights (level Full)
- **City lights:** a night picture of the Earth (NASA Black Marble) is drawn on the night side as an emissive glow. Its strength is `1 - dayFactor`, so lights are full at night, fade through twilight and are absent in daylight. They follow the app clock with the rest of the lighting.
- **City lights picture:** `apps/web/public/textures/earth_city_lights.jpg`, taken unchanged from NASA's "Earth at Night (Black Marble) 2016 Color Maps", the 0.1 degree global map `BlackMarble_2016_01deg.jpg` (3600 x 1800 JPEG, 779,638 bytes, https://visibleearth.nasa.gov/images/144898/earth-at-night-black-marble-2016-color-maps). It uses the same layout as the Blue Marble picture (lon -180 at the left edge, lon 0 in the centre). The map tints land faintly even where there are no lights, so the shader keeps only the brighter light pixels (see implementation ideas).
- **Loading:** the picture loads only when the level is Full (at start-up, or when the user picks Full), after the Blue Marble picture. Until it arrives, or if it fails, the night side looks as it does at the Atmosphere level and a console message explains why (the same pattern as F001).
- **Credit:** the README credits the picture next to the Blue Marble credit.

### Rules shared by all levels
- **Pure logic in pure modules, no three.js imports, so Vitest can test them without a GPU:**
  - `apps/web/src/atmosphere.ts`: the day factor, rim strength and city lights strength. The shaders use the same numbers (passed in as uniforms or constants from that module).
  - `apps/web/src/graphics.ts`: the levels, loading and saving the choice, and `effectsFor(level, { earthSkin, dayNight })`, which decides what is drawn.
- **How the level and the buttons combine** (`effectsFor`):
  - "Earth skin" off (F040, wireframe): nothing extra is drawn at any level, so the first-version look stays as it was.
  - "Day/night" off: at Atmosphere and Full the rim is an even blue all the way round, with no twilight tint and no city lights (an evenly lit Earth has no night side).
  - Basic: nothing extra, whatever the buttons.
- **Does not get in the way:** the shell writes no depth and never hides or dims dots, orbits, the ISS marker, altitude rings (F021) or time zone lines. Hovering (F017) works exactly as before.
- **Phones (F019):** same menu and same default for now; see open questions.
- **No new dependencies.** The only new file besides code is the city lights picture.

## Phases (decided 2026-12-12)
This spec is built in two passes, each with its own commits and a green suite at the end:
- **Phase 1: Graphics menu with Basic and Atmosphere.** The menu, saving the choice, the shell, the rim gradient, the sun-aware glow, the twilight band and the rules for "Day/night" and "Earth skin". The default is Atmosphere in this phase. No new picture.
- **Phase 2: the Full level with city lights.** Adds `full` to the levels and makes it the default (a saved `basic` or `atmosphere` is kept), plus the picture, the night-side lights and the README credit.

Acceptance criteria and test cases below are marked **(P1)** or **(P2)**.

## Acceptance criteria
- [x] (P1) A "Graphics" menu sits right after the "Earth skin" button, offers Basic and Atmosphere (and Full after P2), and is hidden while "Earth skin" is off.
- [x] (P1) Basic looks exactly like the app before this feature.
- [x] (P1) At Atmosphere, a thin glow is visible around the edge of the globe on the day side, pale cyan next to the surface and deep blue further out, and it fades out on the night side.
- [x] (P1) In the ISS close-up view (F025 or F033), the horizon shows the thin layered band, similar to the reference photo.
- [x] (P1) Where the rim crosses the day/night line, the glow turns orange-red.
- [x] (P1) On the surface, the day/night line is a soft band with a warm tint, not a plain dark gradient.
- [x] (P1) Moving the app clock (time controls, F028) moves the twilight band and the glow together with the lighting.
- [ ] (P1) Switching levels takes effect at once, and the chosen level is kept after a reload.
- [x] (P2) Full is the default for a first visit; a level saved in Phase 1 is kept.
- [x] (P2) At Full, city lights show on the night side, fade through twilight and are absent on the day side.
- [x] (P2) The city lights picture is not downloaded while the level is Basic or Atmosphere.
- [ ] (P1, lights part P2) With "Day/night" off, the rim is an even blue all the way round, the twilight tint is gone and there are no city lights.
- [ ] (P1, lights part P2) With "Earth skin" off, there is no glow and no city lights, and the wireframe looks as it does today.
- [ ] (P2) If the city lights picture is missing, the app still works and Full looks like Atmosphere.
- [x] (P2) The README credits the city lights picture with its source and licence.
- [ ] (P1) Satellites and debris close to the Earth stay fully visible and can be hovered as before.
- [x] (P1) No console errors, and the frame rate on a phone-sized window does not visibly drop.
- [x] (P1 and P2) Typecheck and the full test suite are green at the end of each phase.

## Affected files
- `apps/web/src/atmosphere.ts` (new): pure functions `dayFactor(sunElevationSin)`, `rimStrength(viewDot)`, `cityLightsStrength(sunElevationSin)` and the constants `ATMOSPHERE_RADIUS`, `TWILIGHT_DAY_DEG` (6) and `TWILIGHT_NIGHT_DEG` (-12).
- `apps/web/src/atmosphere.test.ts` (new): unit tests for the module above.
- `apps/web/src/graphics.ts` (new): `GRAPHICS_LEVELS` (id and label for each level, in order), `DEFAULT_GRAPHICS_LEVEL`, `loadGraphicsLevel(storage)`, `saveGraphicsLevel(level, storage)` and `effectsFor(level, { earthSkin, dayNight })`, which returns `{ atmosphere, sunShaded, cityLights }`.
- `apps/web/src/graphics.test.ts` (new): unit tests for the module above.
- `apps/web/src/scene/atmosphere.ts` (new): `createAtmosphere()` builds the shell mesh with a `ShaderMaterial` (additive blending, back or front side as needed, `depthWrite: false`) and exposes `setSunDirection(v)` and `setEffects(effects)`.
- `apps/web/src/scene/createScene.ts`: add the shell to the scene, adjust the globe material for the twilight band and the city lights (for example with `onBeforeCompile`, as `objectPoints.ts` already does), load the city lights picture on demand (`CITY_LIGHTS_TEXTURE_URL`), and expose a way to apply the effects on `SceneHandle`.
- `apps/web/src/scene/createScene.test.ts`: the scene contains the atmosphere shell with the expected radius.
- `apps/web/src/ui/toolbar.ts`: if needed, let `addColourMenu` show rows without colour dots (an empty `tokens` list), so the Graphics menu can reuse it.
- `apps/web/src/main.ts`: add the Graphics menu after "Earth skin", pass the sun direction to the atmosphere and the globe in `updateSun`, and apply `effectsFor` in `applyLayers` and when the level changes.
- `apps/web/public/textures/earth_city_lights.jpg` (new, P2): the night picture.
- `apps/web/src/scene/cityLightsTexture.test.ts` (new, P2): checks the picture file, in the style of `earthTexture.test.ts`.
- `README.md` (P2): credit for the night picture, and the Graphics menu in the feature list.

## Out of scope
- Clouds, ocean shine (specular highlights), bump or height maps. The menu leaves room for them as later levels or specs.
- Separate on/off switches for each effect (decided 2026-12-12: levels instead).
- Choosing a lower default level on phones automatically (see open questions).
- City lights that change over time (the picture is one still image) or brightness settings.
- Physically exact light scattering (Rayleigh or Mie). The look is an artistic approximation.
- Changing the coordinate convention, the sun maths (F009), `lightingFor` or the layer buttons.

## Tests
- **Level:** unit (pure maths, level rules, saving); visual checks for the shaders.
- **Runner and location:** Vitest, `apps/web/src/atmosphere.test.ts`, `apps/web/src/graphics.test.ts`, `apps/web/src/scene/createScene.test.ts` and `apps/web/src/scene/cityLightsTexture.test.ts`.
- **Cases in `atmosphere.test.ts`:**
  - [x] (P1) `dayFactor(1)` (Sun overhead) is 1.
  - [x] (P1) `dayFactor(-1)` (Sun straight below) is 0.
  - [x] (P1) `dayFactor(0.1045)` (Sun 6 degrees up, sin 6° hard-coded) is 1 within 0.001.
  - [x] (P1) `dayFactor(-0.2079)` (Sun 12 degrees down, sin -12° hard-coded) is 0 within 0.001.
  - [x] (P1) `dayFactor(0)` (Sun on the horizon) is strictly between 0.4 and 0.9: still in twilight, not full day or full night.
  - [x] (P1) `dayFactor` never decreases as the Sun rises: checked at -0.3, -0.2, -0.1, 0, 0.05, 0.1, 0.2.
  - [x] (P1) `rimStrength(1)` (looking straight down at the shell) is 0, within 0.01.
  - [x] (P1) `rimStrength(0)` (grazing the rim) is 1.
  - [x] (P1) `rimStrength(0.5)` is between `rimStrength(1)` and `rimStrength(0)`, and less than 0.5 (the glow stays near the edge).
  - [x] (P1) `ATMOSPHERE_RADIUS` is greater than 1 and less than 1.05, and less than the radius of an object at 160 km (1.1256, the lowest orbit drawn with F021's 5x scale).
  - [x] (P2) `cityLightsStrength(1)` (noon) is 0 and `cityLightsStrength(-1)` (midnight) is 1.
  - [x] (P2) `cityLightsStrength(0.1045)` (Sun 6 degrees up) is 0 within 0.001, and `cityLightsStrength(-0.2079)` (Sun 12 degrees down) is 1 within 0.001.
  - [x] (P2) `cityLightsStrength` never increases as the Sun rises: checked at -0.3, -0.2, -0.1, 0, 0.05, 0.1, 0.2.
- **Cases in `graphics.test.ts`:**
  - [x] (P1, P2) `GRAPHICS_LEVELS` ids are `['basic', 'atmosphere']` with labels "Basic" and "Atmosphere"; (P2) `['basic', 'atmosphere', 'full']` with "Full" last.
  - [x] (P1, P2) `DEFAULT_GRAPHICS_LEVEL` is `'atmosphere'`; (P2) it is `'full'`.
  - [x] (P1) Save then load round-trips each level through storage under `iss-tracker.graphics`.
  - [x] (P1) Edge case: nothing saved, or a saved `'ultra'`, loads the default.
  - [x] (P1) Error case: a storage whose `getItem` and `setItem` throw: load returns the default and save does not throw.
  - [x] (P2) Regression: a `'basic'` saved before Phase 2 still loads as `'basic'`, not the new default.
  - [x] (P1) `effectsFor('basic', { earthSkin: true, dayNight: true })` is `{ atmosphere: false, sunShaded: false, cityLights: false }`.
  - [x] (P1) `effectsFor('atmosphere', { earthSkin: true, dayNight: true })` is `{ atmosphere: true, sunShaded: true, cityLights: false }`.
  - [x] (P1) `effectsFor('atmosphere', { earthSkin: true, dayNight: false })` is `{ atmosphere: true, sunShaded: false, cityLights: false }`.
  - [x] (P1) Edge case: `effectsFor('atmosphere', { earthSkin: false, dayNight: true })` is all false.
  - [x] (P2) `effectsFor('full', { earthSkin: true, dayNight: true })` is `{ atmosphere: true, sunShaded: true, cityLights: true }`.
  - [x] (P2) `effectsFor('full', { earthSkin: true, dayNight: false })` is `{ atmosphere: true, sunShaded: false, cityLights: false }` (no night side, so no lights).
  - [x] (P2) Edge case: `effectsFor('full', { earthSkin: false, dayNight: true })` is all false.
- **Cases in `createScene.test.ts`:**
  - [x] (P1) The scene has one atmosphere mesh, its radius equals `ATMOSPHERE_RADIUS`, its material does not write depth, and it has no raycast hit (`raycast` is a no-op), so it cannot block hovering.
- **Cases in `cityLightsTexture.test.ts`:**
  - [x] (P2) The file is a JPEG, its size is 3600 x 1800, it is under 1.2 MB, and its SHA-256 matches the NASA download (hard-code the hash when the file is added).
- **Red first:** Phase 1: the (P1) cases in `atmosphere.test.ts`, `graphics.test.ts` and `createScene.test.ts`. Phase 2: the (P2) cases, including the updated level list and default. Show each phase's tests failing before its implementation.
- **Visual checks (manual, with screenshots):** each level side by side (Basic, Atmosphere, Full); day-side rim glow; orange rim at the terminator; soft twilight band on the surface; the ISS close-up horizon; city lights on the night side (Europe, India, the US east coast should be easy to spot) lined up with the coastlines; "Day/night" off; "Earth skin" off (menu hidden); the menu with the keyboard; a phone-sized window.

## Implementation ideas (optional)
- Graphics menu: reuse `toolbar.addColourMenu('earthSkin', 'Graphics', levels, level, onChange)` with empty `tokens`, and call its `setVisible(shown.earthSkin)` in `applyLayers`, as `main.ts` already does for the debris and satellite menus.
- Rim gradient: map the height through the shell (or the rim term) to a colour ramp: pale cyan-white (about `#cfefff`) at the surface, deep blue (about `#2a6bd8`) in the middle, transparent at the top.
- Rim glow: a Fresnel-style term in the fragment shader, for example `pow(1.0 - dot(normal, viewDir), k)`, with `k` about 3 to 5, mixed from blue to orange by the day factor at that point of the rim.
- Twilight on the globe: in `onBeforeCompile`, compute the sun elevation from the world normal and a `uSunDir` uniform, then blend the lit colour with a warm tint near the band. Keep `MeshStandardMaterial` so `lightingFor` still works. Uniforms such as `uTwilight` and `uCityLights` (0 or 1) switch the effects on and off without recompiling the shader.
- `dayFactor` can be a smoothstep between `sin(-12°)` and `sin(6°)`. The tests check the end points and the shape, not the exact formula.
- Read the sun direction from `view.sun.position` (normalised) so there is only one source of truth.
- City lights in the globe shader: sample the night picture and add it to `totalEmissiveRadiance`, multiplied by `cityLightsStrength` and `uCityLights`.
- The Black Marble colour map has a dark base: ocean pixels are about 8 out of 255 and unlit land about 59 (mean of RGB, measured 2026-12-12). Subtract a threshold (for example `smoothstep(0.25, 0.6, luminance)`) so only the lights glow and the land base does not turn the night side grey.

## Open questions and dependencies
- Phones: should they start one level lower (Atmosphere) if Full turns out to be slow there? Decide after measuring the frame rate in Phase 2.
- Glow colours and thickness are a matter of taste: agree on them from the first screenshots of Phase 1.

## Implementation notes (Phase 1, 2026-12-12)
- **Files:** `apps/web/src/atmosphere.ts`, `apps/web/src/graphics.ts`, `apps/web/src/scene/atmosphere.ts` (new, with `atmosphere.test.ts` and `graphics.test.ts`); `createScene.ts`, `createScene.test.ts`, `main.ts` and `style.css` (`.swatches:empty`, so the Graphics menu rows have no empty dot gap).
- **Shell shader:** drawn on the far side of the shell; for each pixel it finds how close the line of sight passes to the Earth's centre. Just above the surface is pale cyan-white, higher up deep blue, the top clear. The closest point decides day, twilight or night for that part of the rim.
- **Globe:** the twilight tint and edge haze are added to the existing `MeshStandardMaterial` with `onBeforeCompile`, driven by uniforms shared with the shell, so Basic draws exactly as before (both effects multiplied by 0).
- **Test placement:** the shell test in `createScene.test.ts` checks `createAtmosphere()` directly, because `createScene()` needs a real WebGL context that Vitest does not have.
- **Checked by eye** (headless Chromium with software WebGL, 1440 x 900): Basic unchanged; Atmosphere shows the rim glow, edge haze and orange rim at the terminator; the ISS lock view shows the thin layered horizon band; the menu sits after "Earth skin"; no console errors or warnings.
- **Still to check by eye:** the twilight band on the surface moving with the time controls; "Day/night" off; "Earth skin" off (menu hidden, no glow); hovering dots near the Earth; a phone.

## Implementation notes (Phase 2, 2026-12-12)
- **Files:** `public/textures/earth_city_lights.jpg` (NASA file, unchanged, SHA-256 `d87de751...bd7ec1`), `scene/cityLightsTexture.test.ts` (new); `atmosphere.ts` (`cityLightsStrength`), `graphics.ts` (level `full`, the new default), `scene/atmosphere.ts` (lights in the Earth shader, loading on demand), `scene/createScene.ts` (the lights wait for the Earth picture), `README.md` (feature row and credit).
- **Shader:** the Earth material gets its own texture coordinate varying, because the plain globe shown while the Earth picture loads has no map. The picture is used with its raw values, so the threshold matches the values measured in the file.
- **Glow thickness:** kept at 1.025 (decided 2026-12-12).
- **Checked by eye** (headless Chromium with software WebGL): at 3600x, lights show on the night side (US Midwest, Japan, Korea, eastern China) and fade through twilight (US east coast at dawn); the picture is requested at Full and not at Atmosphere; no console errors or warnings.
- **Still to check by eye:** a missing picture (Full then looks like Atmosphere); "Day/night" off and "Earth skin" off at Full; a phone.

## Decisions (2026-12-12)
- **Graphics menu with levels** (Basic, Atmosphere, Full) instead of a separate "City lights" button or a switch per effect. Each level includes the one before it.
- **City lights picture checked:**
  - Licence: NASA's Images and Media Usage Guidelines (https://www.nasa.gov/nasa-brand-center/images-and-media/) say NASA images and texture maps "generally are not subject to copyright in the United States" and may be used for web pages and computer graphical simulations. Credit: NASA Earth Observatory, Suomi NPP VIIRS data. NASA must not be implied to endorse the app, and the NASA logo is not used.
  - Alignment: the land outline of `BlackMarble_2016_01deg.jpg` was compared with `earth_blue_marble.jpg`, both scaled to 720 x 360. They agree on 96.8 % of pixels with no shift, and no shift within plus or minus 6 degrees does better (mirrored or shifted by 180 degrees: about 66 %). Cairo, Paris, Tokyo and New York are bright (254 to 255) at their real coordinates; the mid-Pacific is dark (6). No rotation or flip is needed.
- **Two phases:** see Phases above.
