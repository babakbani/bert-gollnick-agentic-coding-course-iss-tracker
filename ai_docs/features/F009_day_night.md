# F009: Day/night

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F002

## Goal
The globe is lit from the Sun's real direction for the current time, so the day side, night side and the terminator line between them are where they really are.

## User story
As a visitor, I want to see which half of the Earth is in daylight so that I understand why the ISS is sometimes in sunlight and sometimes eclipsed.

## Current behaviour
`apps/web/src/scene/createScene.ts` has a directional light at a fixed position (5, 3, 5). The lighting has nothing to do with the real Sun.

## Requirements
- A pure function computes the subsolar point (the lat/lon where the Sun is overhead) for a given UTC time, with no extra dependencies.
- The directional light points from that subsolar point (converted with `geo.ts`) towards the globe; the Earth itself stays fixed.
- The light direction updates once a minute.
- The night side is dark but not black (ambient light keeps continents faintly visible).

## Acceptance criteria
- [ ] The day/night boundary in the app matches a reference day/night map (e.g. timeanddate.com) for the current time.
- [x] At the June solstice the subsolar latitude is about 23.44 degrees N.
- [ ] The lighting moves over time (compare two screenshots 30 minutes apart).

## Affected files
- `apps/web/src/sun.ts` (new): `subsolarPoint(date)` returns `{ lat, lon }` in degrees.
- `apps/web/src/sun.test.ts` (new).
- `apps/web/src/scene/createScene.ts`: position the directional light from `subsolarPoint`.
- `apps/web/src/main.ts`: update the light every minute.

## Out of scope
- City lights texture on the night side.
- Atmosphere glow.
- Computing ISS eclipse ourselves (the API's `visibility` is used in F005).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/sun.test.ts`
- **Cases (expected values hard-coded from an independent reference, within 1 degree):**
  - [x] 2026-06-21T12:00:00Z: subsolar lat about 23.44 N, lon about 0 (within 1 degree, allowing for the equation of time of about -1.5 minutes).
  - [x] 2026-12-21T12:00:00Z: subsolar lat about 23.44 S, lon about -0.5.
  - [x] 2026-03-20T12:00:00Z (equinox): subsolar lat within 1 degree of 0.
  - [x] Six hours later on the same date, the subsolar lon has moved about 90 degrees west.
  - [x] Cross-check: the F003 fixture's `solar_lat` (-22.27488) and `solar_lon` (349.85444, i.e. -10.14556) at timestamp 1796387446 match `subsolarPoint` within 1 degree.
- **Red first:** all of the above.
- **Visual check:** compare with a reference day/night map.

## Implementation ideas (optional)
Use the low-precision NOAA / Astronomical Almanac solar position formulas (mean longitude, mean anomaly, ecliptic longitude, obliquity, equation of time). Accurate to well under 1 degree, no dependency needed.

## Open questions and dependencies
- Reference values for the solstice and equinox tests: confirm from one source (suggest the NOAA solar calculator) and note it in the test file.

## Implementation notes
- No dependency: low-precision Astronomical Almanac formulas in `apps/web/src/sun.ts`. Cross-checked against wheretheiss.at's `solar_lat`/`solar_lon`.
- Visual check: compare the terminator with a reference day/night map.
