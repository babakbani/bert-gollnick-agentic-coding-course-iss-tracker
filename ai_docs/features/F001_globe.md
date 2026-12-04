# F001: Globe

**Status:** Draft
**Created:** 2026-12-04
**Related specs:** F002, F008, F009

## Goal
Replace the blue wireframe placeholder with a realistic textured Earth in a starfield, so the app looks like a view of the planet from space and gives the ISS marker something to sit on.

## User story
As a visitor, I want to see a recognisable Earth that I can rotate so that I can tell where on the planet the ISS is.

## Current behaviour
`apps/web/src/scene/createScene.ts` builds a wireframe `SphereGeometry(1, 64, 64)` with a blue `MeshStandardMaterial`, an ambient light, one directional light, `OrbitControls`, and a resize handler (`resize()`, already tested). There is no texture and no starfield. `apps/web/public/` is empty.

## Requirements
- The globe uses a public-domain NASA Blue Marble texture stored in `apps/web/public/textures/` (no runtime hotlinking).
- The texture is rotated so that lat 0 / lon 0 sits on +X, matching the convention in `apps/web/src/geo.ts` (the formula is not changed).
- The scene has one ambient light and one directional light.
- A starfield (points on a large sphere around the scene) surrounds the globe.
- The canvas fills the window and follows window resizes (camera aspect and renderer size).
- If the texture fails to load, the globe still renders with a plain colour and an error is logged once.

## Acceptance criteria
- [ ] Opening http://localhost:8081 shows a textured Earth, not a wireframe.
- [ ] Africa faces the camera when the camera looks down the +X axis at lat 0, lon 0.
- [ ] Stars are visible behind the globe.
- [ ] Resizing the window keeps the globe round (no stretching).
- [ ] The scene builds without throwing.
- [ ] No console errors on load.

## Affected files
- `apps/web/src/scene/createScene.ts`: split into small builders (`createGlobe`, `createStarfield`, `createLights`); keep `resize()`.
- `apps/web/src/scene/starfield.ts` (new): pure function that generates star positions.
- `apps/web/src/scene/starfield.test.ts` (new).
- `apps/web/src/scene/createScene.test.ts`: add scene-builder tests.
- `apps/web/public/textures/earth_blue_marble.jpg` (new asset).
- `README.md`: credit the texture source and its licence.

## Out of scope
- Day/night shading and city lights (F009).
- Clouds, bump or specular maps.
- Keyboard controls (F008).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/scene/starfield.test.ts` and `apps/web/src/scene/createScene.test.ts`
- **Cases:**
  - [ ] `generateStarPositions(500, 50, seededRandom)` returns 1500 numbers (500 x 3).
  - [ ] Every generated star lies at distance 50 (within 1e-6) from the origin.
  - [ ] The same seed gives the same positions (deterministic).
  - [ ] `createGlobe(texture)` returns a mesh with radius 1 whose material has the given texture as `map`.
  - [ ] `createGlobe(null)` (texture failed) returns a mesh with a plain colour material and does not throw.
  - [ ] `createLights()` returns exactly one `AmbientLight` and one `DirectionalLight`.
  - [ ] Existing: `resize()` updates camera aspect to 1600/900 and calls `setSize(1600, 900)`.
- **Red first:** the starfield tests and the `createGlobe` tests.
- **Visual checks (cannot be unit tested):** texture orientation (Africa on +X) and overall look in the browser.

## Implementation ideas (optional)
Build the scene from pure builder functions that take a texture or a random source as an argument, so they run in Node without a WebGL context. Load the texture with `TextureLoader` in `main.ts` only. Use `THREE.Points` with a `BufferGeometry` for the stars.

## Open questions and dependencies
- Which Blue Marble resolution? Suggest 4096 x 2048 JPEG (roughly 1 to 2 MB) as a balance of quality and load time.
- Confirm the exact NASA source URL and licence wording for the README.
