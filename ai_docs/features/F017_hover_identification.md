# F017: Hover identification card

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F012, F014, F015, F016

## Goal
Hovering over (or tapping) a satellite or debris dot shows a small card: its name, who operates it, what kind of object it is, its country, launch date, status and orbit. Users learn what each dot actually is, for example "STARLINK-1008, SpaceX".

## User story
As a visitor, I want to point at a dot and see what it is and who owns it so that the cloud of dots becomes a set of real objects.

## Current behaviour
After F015 and F016, dots are drawn but anonymous. The API response (F014) already carries `name`, `type`, `owner`, `launchDate`, `opsStatus`, `apogeeKm`, `perigeeKm` and `inclinationDeg`. CelesTrak gives the owner **country or agency** (for example `US`, `PRC`, `CIS`, `UK`), not the company.

Verified in SATCAT on 2026-12-04: all 13,046 `STARLINK-*` objects have owner `US`; all 656 `ONEWEB-*` have `UK`; `FENGYUN 1C DEB` (3,532 rows) `PRC`; `COSMOS 2251 DEB` (1,714) `CIS`; `IRIDIUM 33 DEB` (656) `US`. Status codes: `+` operational, `-` not operational, `P` partially operational, `B` backup, `S` spare, `X` extended mission, `D` decayed, empty for unknown.

## Requirements
- **Picking:** on pointer move (at most once per animation frame), find the nearest visible dot within 6 px of the pointer across the debris and satellites layers. Taps do the same on touch screens.
- **Card** (Quiet Glass panel, F012 tokens), placed next to the pointer and kept inside the window:
  - Line 1: name, then operator and country, e.g. "STARLINK-1008 · SpaceX · United States".
  - Line 2: type and status, e.g. "Payload · Partially operational", and the launch date, e.g. "Launched 11 Nov 2019".
  - Line 3: "Altitude 350 to 356 km · Inclination 53.1°".
  - For known debris clouds, a short origin line, e.g. "From China's 2007 anti-satellite test" (Fengyun-1C) or "From the 2009 Iridium 33 and Cosmos 2251 collision".
  - Missing fields are left out, never shown as "null" or "undefined".
- **Operator lookup** (pure, by name prefix, case-insensitive): `STARLINK` SpaceX, `ONEWEB` OneWeb (Eutelsat), `IRIDIUM` Iridium, `GPS` US Space Force, `GALILEO` European Union (EUSPA), `GLONASS` / `COSMOS` Russia, `BEIDOU` China (CNSA). Anything else shows the country only.
- **Country names** from SATCAT codes (pure map): `US` United States, `PRC` China, `CIS` Russia (former USSR), `UK` United Kingdom, `FR` France, `JPN` Japan, `IND` India, `ESA` European Space Agency; unknown codes are shown as the code.
- The hovered dot is highlighted (larger, amber) while the card is shown; the card hides when the pointer leaves, on Escape, or when its layer is turned off.
- The card is announced politely to screen readers (`role="status"`), and does not steal focus.

## Acceptance criteria
- [ ] Hovering a Starlink dot shows "STARLINK-… · SpaceX · United States" with type, status, launch date and orbit.
- [ ] Hovering a Fengyun-1C debris dot shows "Debris · China" and the 2007 anti-satellite test origin line.
- [ ] Tapping a dot on a phone shows the same card; tapping empty space hides it.
- [ ] The card never goes off screen near the window edges.
- [ ] Moving the pointer quickly over many dots does not make the camera stutter.

## Affected files
- `apps/web/src/identify.ts` (new) and `identify.test.ts` (new): `operatorFor(name)`, `countryName(code)`, `typeLabel(code)`, `statusLabel(code)`, `debrisOrigin(name)`, `cardLines(object)`.
- `apps/web/src/scene/picking.ts` (new) and `picking.test.ts` (new): pure `nearestScreenPoint(points, pointer, maxPx)` on already-projected screen coordinates.
- `apps/web/src/ui/objectCard.ts` (new): renders and positions the card (`placeCard` pure, tested).
- `apps/web/src/main.ts`: pointer and touch listeners, highlight.
- `apps/web/src/style.css`: card style using the F012 tokens.

## Out of scope
- Clicking to follow an object, or drawing its orbit.
- Hover on the ISS marker or the astronaut.
- Live operator data from other databases (for example the UCS Satellite Database).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/identify.test.ts`, `apps/web/src/scene/picking.test.ts`
- **Cases:**
  - [x] `operatorFor("STARLINK-1008")` is `"SpaceX"`; `operatorFor("oneweb-0012")` is `"OneWeb (Eutelsat)"`; `operatorFor("ISS (ZARYA)")` is `null`.
  - [x] `countryName("PRC")` is `"China"`; `countryName("CIS")` is `"Russia (former USSR)"`; `countryName("XYZ")` is `"XYZ"`.
  - [x] `typeLabel("R/B")` is `"Rocket body"`; `statusLabel("P")` is `"Partially operational"`; `statusLabel("")` is `"Status unknown"`.
  - [x] `debrisOrigin("FENGYUN 1C DEB")` mentions 2007; `debrisOrigin("COSMOS 2251 DEB")` and `debrisOrigin("IRIDIUM 33 DEB")` mention the 2009 collision; `debrisOrigin("STARLINK-1008")` is `null`.
  - [x] `cardLines` for the STARLINK-1008 fixture (type `PAY`, owner `US`, launch `2019-11-11`, status `P`, 350 to 356 km, 53.14°) gives exactly: `"STARLINK-1008 · SpaceX · United States"`, `"Payload · Partially operational · Launched 11 Nov 2019"`, `"Altitude 350 to 356 km · Inclination 53.1°"`.
  - [x] `cardLines` for an object with only a name returns just the name line (no "null").
  - [x] `nearestScreenPoint` picks the closest point within 6 px, returns `null` when none is that close, and ignores hidden points.
  - [x] `placeCard` flips the card to the left of the pointer when it would overflow the right edge, and above when it would overflow the bottom.
- **Red first:** all `identify` cases, then `nearestScreenPoint` and `placeCard`.
- **Visual checks:** hover and tap on real dots, card placement at the edges, smooth camera while hovering.

## Implementation ideas (optional)
Project the visible points to screen space only when the pointer moves (reuse one buffer), then run `nearestScreenPoint`; at 15,800 points that is well under a few milliseconds. `THREE.Raycaster` with a `Points` threshold is an alternative but its threshold is in world units, which is awkward with fixed-size dots.

## Open questions and dependencies
- Depends on F014, F015 and F016 (hover works with whichever layers are on).
- Decided 2026-12-04: start with the operators listed above; add more constellations later. Hover only applies to visible layers, which start off.

## Implementation notes
- Text logic: `apps/web/src/identify.ts`; picking helpers: `apps/web/src/scene/picking.ts` (also `isBehindEarth`, so dots hidden by the globe are not picked); card: `apps/web/src/ui/objectCard.ts`, `#objectCard` in `index.html`.
- Picking runs at most once per frame, only after the pointer moved, and only over visible layers. Touch: a tap picks, a tap on empty space or Escape hides the card. The hovered dot gets an amber highlight.
- Visual checks still needed: hover over a Starlink dot and a debris dot; card stays on screen near the edges.
