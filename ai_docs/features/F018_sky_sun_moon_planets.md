# F018: Sky layer: Sun, Moon and planets

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F009, F011, F012, F017

## Goal
A **Sky** toolbar button shows the Sun, the Moon and the planets (Mercury to Neptune) in the background sky, each in its real direction as seen from Earth at the current time, with its name. Distances are not to scale, but every direction is true, so the view doubles as a simple live sky map.

## User story
As a visitor, I want to see where the Sun, Moon and planets are right now relative to the Earth and the ISS so that the tracker shows the wider sky, not just low orbit.

## Current behaviour
`apps/web/src/sun.ts` computes the subsolar point (the lat/lon where the Sun is overhead), used by F009 to place the directional light. The starfield (`apps/web/src/scene/starfield.ts`) sits on a sphere of radius 50 around the Earth. The scene is Earth-fixed: lat/lon never rotate, so a sky object's direction is the point on Earth it is directly above (its "sub-point"), the same idea as the subsolar point.

## Requirements
- A new layer key `sky`, label "Sky", **off by default**, saved with the other layers.
- Pure functions compute, for any UTC date:
  - the Sun's sub-point (reuse `subsolarPoint`);
  - the Moon's sub-point (low-precision lunar formula, error under 0.5 degrees);
  - each planet's sub-point from Keplerian elements (JPL "Approximate Positions of the Planets", valid 1800 to 2050), via geocentric right ascension and declination and Greenwich sidereal time.
- Each body is drawn at distance 45 (inside the starfield) in its sub-point direction (`latLonToVector3(lat, lon, 0, 45)`):
  - the Sun as a soft glowing disc (warm white, no texture file: a canvas-drawn radial gradient), the largest object;
  - the Moon as a pale grey disc;
  - planets as small coloured dots (Mercury grey, Venus pale yellow, Mars red-orange, Jupiter beige, Saturn gold, Uranus pale cyan, Neptune blue);
  - a small text label under each (Inter, `--muted`), readable but quiet.
- The Sun drawn in the sky lines up with the F009 lighting: the lit side of the Earth faces the drawn Sun.
- Positions update once a minute (they move slowly).
- Turning the layer off hides all bodies and labels.

## Acceptance criteria
- [ ] Clicking Sky shows the Sun, Moon and seven planets with names.
- [ ] The Earth's lit side faces the drawn Sun when Day/night is on.
- [ ] Positions match a planetarium app (for example Stellarium) for the current time to within about a degree.
- [ ] Clicking Sky again hides them; the choice survives a reload.

## Affected files
- `apps/web/src/astro/planets.ts` (new) and `planets.test.ts` (new): Keplerian elements, `planetRaDec(name, date)`.
- `apps/web/src/astro/moon.ts` (new) and `moon.test.ts` (new): `moonRaDec(date)`.
- `apps/web/src/astro/subPoint.ts` (new) and `subPoint.test.ts` (new): `gmstDegrees(date)`, `raDecToSubPoint(ra, dec, date)`.
- `apps/web/src/scene/sky.ts` (new): sprites and labels.
- `apps/web/src/layers.ts`, `apps/web/src/layers.test.ts`: `sky` key, default off.
- `apps/web/src/main.ts`: wire the layer and the once-a-minute update.

## Out of scope
- True distances or sizes (option B, a separate solar system view).
- Dwarf planets, comets, asteroids and planetary moons.
- Rise and set times, or which bodies are visible from the user's location.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/astro/*.test.ts`, `apps/web/src/layers.test.ts`
- **Cases (reference values hard-coded from NASA JPL Horizons, geocentric apparent RA/Dec, recorded when implementing):**
  - [x] `gmstDegrees` at 2000-01-01T12:00:00Z (J2000.0) is 280.46 (within 0.01).
  - [x] `raDecToSubPoint`: a body at RA equal to the current GMST and Dec 0 has sub-point lat 0, lon 0; Dec 23.44 gives lat 23.44.
  - [x] Moon RA/Dec at a reference date within 0.5 degrees of Horizons.
  - [x] Venus, Mars, Jupiter and Saturn RA/Dec at a reference date within 1 degree of Horizons.
  - [x] Mercury, Uranus and Neptune RA/Dec within 1 degree of Horizons.
  - [x] The Sun's sub-point from the sky module equals `subsolarPoint` (consistency with F009 lighting).
  - [x] `DEFAULT_LAYERS.sky` is `false`.
- **Red first:** `gmstDegrees`, `raDecToSubPoint`, then the Moon and planet cases.
- **Visual checks:** all nine bodies drawn and labelled; lit side faces the Sun; compare with Stellarium or a similar app.

## Implementation ideas (optional)
Ecliptic to equatorial with obliquity 23.43928 degrees. Geocentric position = planet heliocentric position minus the Earth-Moon barycentre heliocentric position (close enough at this accuracy). Labels as canvas-text sprites with `sizeAttenuation: false`.

## Open questions and dependencies
- Decided 2026-12-04: option A (sky directions, not a solar system view), off by default.

## Implementation notes
- Maths in `apps/web/src/astro/` (`subPoint.ts`, `moon.ts`, `planets.ts`, `sky.ts`); tests in `astro/subPoint.test.ts` and `astro/bodies.test.ts` (one file for the Moon and planets instead of separate `moon.test.ts` and `planets.test.ts`).
- Reference values: NASA JPL Horizons, geocentric apparent RA/Dec at 2026-12-04 12:00 UTC, fetched while implementing and hard-coded in the test.
- Drawing: `apps/web/src/scene/sky.ts` (canvas-drawn discs and labels at distance 45), updated once a minute in `main.ts`.
- Visual checks still needed: all nine bodies with labels, the lit side of the Earth facing the drawn Sun, and a comparison with Stellarium.
