# F020: Debris size from radar cross section

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F014, F015, F017

## Goal
The user can see roughly how big each tracked piece of debris is: the hover card shows its radar size, and bigger debris is drawn as bigger dots, so the large, dangerous fragments stand out from the small ones.

## User story
As a visitor looking at the debris clouds, I want to see which pieces are large and which are small so that I understand what is really up there around the ISS.

## Current behaviour
- `services/api/src/satellites.ts` downloads CelesTrak's `satcat.csv` (`SATCAT_URL`) once a day. `parseSatcatCsv` keeps ID, type, owner, launch date, status, apogee, perigee and inclination. The file's `RCS` column (radar cross section in m²) is read but dropped.
- `services/api/src/satDb.ts` stores SATCAT in the `satcat` table, which has no `rcs` column. `loadGroups` joins it into each object sent by `GET /api/satellites?group=...`.
- `apps/web/src/data/satellitesClient.ts` (`SpaceObject`) has no size field.
- `apps/web/src/scene/objectPoints.ts` draws every object as a fixed-size dot (2.5 px, `PointsMaterial` with `sizeAttenuation: false`).
- `apps/web/src/identify.ts` (`cardLines`) builds the hover card (F017): name, operator, country; type, status, launch; "Altitude X to Y km" from SATCAT perigee and apogee, inclination; debris origin.
- Test sample `services/api/tests/fixtures/satcat-sample.csv`: ISS 399.0524, IRIDIUM 33 2.5190, two IRIDIUM 33 DEB 0.4937 and 0.1480, STARLINK-1008 blank.

## Requirements
- **Store RCS:** `parseSatcatCsv` reads `RCS` as a number in m², or `null` when blank or not a number. `SatcatEntry`, `StoredObject` and the `satcat` table gain `rcs` (`rcsM2` in TypeScript); `loadGroups` returns it, so `/api/satellites` includes `rcsM2` on every object.
- **Existing databases:** on open, if the `satcat` table has no `rcs` column, add it (`ALTER TABLE ... ADD COLUMN rcs REAL`) and clear the `satcat` entry in `fetch_log`, so the next request downloads SATCAT again instead of waiting up to 24 hours.
- **Size bands (pure, web):** `rcsBand(rcsM2)` returns `"small"` below 0.1 m², `"medium"` from 0.1 up to and including 1 m², `"large"` above 1 m², and `null` when unknown. These are the usual Space-Track bands.
- **Hover card:** `cardLines` adds `Radar size 0.49 m² (medium)` to the orbit line, after inclination. Values below 10 m² show 2 decimals, 10 m² and more show whole numbers with a thousands separator (`en-US`); below 0.01 m² shows `<0.01 m²`. Unknown RCS adds nothing. The card wording makes clear this is radar size, not a measured length.
- **Debris dot size (pure, web):** `dotSizeFor(band)` gives the debris dot size in pixels: small 2, medium 3, large 4.5, unknown 2.5 (today's size). Only the debris layer uses it; satellites keep 2.5 px.
- **Drawing:** the debris points get a per-object size, drawn in one draw call as today. The hover highlight (F017) stays on the right object.
- Sizes are fixed per object and set when a group loads, not every tick.

## Acceptance criteria
- [x] `curl "http://localhost:8081/api/satellites?group=debris"` returns objects with `rcsM2` (a number or `null`).
- [ ] Hovering a debris piece with a known RCS shows "Radar size ... m² (small/medium/large)".
- [ ] With the Debris layer on, large debris is visibly bigger than small debris; satellites are unchanged.
- [ ] Hover still identifies the dot under the pointer, for small and large dots.
- [x] An existing database from before F020 gets the new column and RCS values without being deleted by hand.
- [x] Typecheck and the full test suite are green.

## Affected files
- `services/api/src/satellites.ts`: `SatcatEntry.rcsM2`, parse `RCS` in `parseSatcatCsv`.
- `services/api/src/satDb.ts`: `rcs` column, migration for existing databases, `saveSatcat` and `loadGroups`.
- `services/api/tests/satellites.test.ts`: RCS parsing, storage and migration cases.
- `apps/web/src/data/satellitesClient.ts`: `SpaceObject.rcsM2` (and its parser, if it validates fields).
- `apps/web/src/identify.ts`: `rcsBand`, `formatRcs`, card line. `apps/web/src/identify.test.ts`: cases below.
- `apps/web/src/scene/objectPoints.ts`: optional per-point size.
- `apps/web/src/scene/debrisSize.ts` (new, pure): `dotSizeFor`; `apps/web/src/scene/debrisSize.test.ts` (new).
- `apps/web/src/data/objectLayer.ts`, `apps/web/src/main.ts`: pass per-object sizes for the debris layer.

## Out of scope
- Physical size in metres or mass: RCS is radar reflectivity and only a rough guide.
- Objects too small to be tracked (below about 10 cm in low orbit): they are not in the catalogue.
- Size-based dots for the satellites layer.
- Showing or colouring objects by altitude (see open questions).

## Tests
- **Level:** unit (API and web), plus a visual check
- **Runner and location:** Vitest, `services/api/tests/satellites.test.ts`, `apps/web/src/identify.test.ts`, `apps/web/src/scene/debrisSize.test.ts`
- **Cases:**
  - [x] `parseSatcatCsv(fixture)`: NORAD 24946 (IRIDIUM 33) has `rcsM2` `2.519`; 25544 (ISS) `399.0524`; STARLINK-1008 `null`.
  - [x] A row whose `RCS` is not a number (for example `N/A`) gives `rcsM2` `null`.
  - [x] `saveSatcat` then `loadGroups` returns `rcsM2` for a stored object.
  - [x] Opening a database whose `satcat` table was created without `rcs` adds the column and removes the `satcat` row from `fetch_log`.
  - [x] `rcsBand(0.05)` is `"small"`, `rcsBand(0.1)` `"medium"`, `rcsBand(1)` `"medium"`, `rcsBand(1.01)` `"large"`, `rcsBand(null)` `null`.
  - [x] `formatRcs(0.4937)` is `"0.49 m²"`, `formatRcs(2.519)` `"2.52 m²"`, `formatRcs(399.0524)` `"399 m²"`, `formatRcs(12345.6)` `"12,346 m²"`, `formatRcs(0.004)` `"<0.01 m²"`.
  - [x] `cardLines` for IRIDIUM 33 DEB with `rcsM2: 0.4937` has an orbit line ending in `Radar size 0.49 m² (medium)`; with `rcsM2: null` the line has no radar size.
  - [x] `dotSizeFor("small")` is `2`, `"medium"` `3`, `"large"` `4.5`, `null` `2.5`.
- **Red first:** the `parseSatcatCsv` RCS cases, then `rcsBand`, `formatRcs` and `dotSizeFor`.
- **Visual check:** Debris layer on: large pieces bigger than small ones; hover a few and compare the card's band with the dot size.

## Implementation notes
- Live data check (2026-12-05): 2,616 of 2,688 debris objects have an RCS value.
- Dot sizes are rebuilt from the worker's `indices` on every position update (a few thousand numbers, cheap), not only when a group loads.
- Per-dot size patches the stock `PointsMaterial` shader (`pointSize` attribute) instead of a new shader.
- Still to check by eye: dot sizes and the card line in the browser.

## Implementation ideas (optional)
- Per-point size in three.js needs a small custom shader: a `size` buffer attribute and `gl_PointSize = size * pixelRatio` (ask the `threejs-specialist` agent). Keeping one `Points` object keeps the worker's draw order and the hover lookup unchanged.
- The worker only sends positions for objects it could propagate (`indices`), so build the size buffer from `indices` each time it changes, not from the full object list.

## Open questions and dependencies
- **Altitude:** each object already has an altitude: it is propagated every second and drawn at its real altitude (exaggerated 5x below 2,000 km by `apps/web/src/orbit/displayRadius.ts`), and the card shows SATCAT's "Altitude X to Y km". Telling the debris shells apart from satellites and the ISS by eye is still hard in 3D. A separate spec (F021) could add an altitude cue, for example colour by altitude or a small side chart of objects per altitude band with the ISS marked.
- Depends on F014 (SATCAT storage), F015 (debris layer) and F017 (hover card).
