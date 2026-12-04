# F002: Coordinate module

**Status:** Implemented (built in Phase 1; lon-wrap test and mutation check added 2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F004, F007

## Goal
One trusted function converts latitude, longitude and altitude into 3D scene coordinates, so everything placed on or above the globe (ISS marker, trails, orbits) agrees.

## User story
As a developer, I want a single, tested lat/lon/alt to scene-coordinates function so that every feature puts things in the same place on the globe.

## Current behaviour
`apps/web/src/geo.ts` exports `latLonToVector3(latDeg, lonDeg, altitudeKm = 0, radius = 1)` and `EARTH_RADIUS_KM = 6371`, implementing the cookbook convention. `apps/web/src/geo.test.ts` has 7 tests with hard-coded expected values. It rejects latitudes outside -90 to 90.

## Requirements
- `x = r cos(lat) cos(lon)`, `y = r sin(lat)`, `z = -r cos(lat) sin(lon)`, with `r = R (1 + alt_km / 6371)`.
- Lat and lon are given in degrees; the module converts to radians.
- No three.js or DOM imports in `geo.ts`.
- Latitude outside -90 to 90 throws a `RangeError`.
- Longitude outside -180 to 180 is accepted and wraps naturally (e.g. 270 equals -90).

## Acceptance criteria
- [x] (0, 0, 0 km) gives (R, 0, 0).
- [x] (90, 0, 0 km) gives (0, R, 0).
- [x] (0, 90, 0 km) gives (0, 0, -R).
- [x] Altitude 6371 km doubles the radius.
- [x] Longitude 270 gives the same point as longitude -90.
- [x] Mutation check passes: each of the mutations below makes at least one test fail.

## Affected files
- `apps/web/src/geo.ts`: already implemented.
- `apps/web/src/geo.test.ts`: add the longitude-wrap test.

## Out of scope
- The inverse conversion (scene to lat/lon).
- Geodetic (ellipsoid) corrections: the Earth is treated as a sphere.

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/geo.test.ts`
- **Cases:**
  - [x] Lat 0, lon 0 on +X: (2, 0, 0) for R = 2.
  - [x] North Pole on +Y: (0, 2, 0).
  - [x] Lat 0, lon 90E on -Z: (0, 0, -2).
  - [x] Lat 0, lon 180 on -X.
  - [x] Altitude 6371 km gives x = 4 for R = 2.
  - [x] Lat 30, lon -45 gives (1.224745, 1, 1.224745).
  - [x] Lat 91 throws `RangeError`.
  - [x] Lon 270 equals lon -90: (0, 0, 2) for R = 2.
- **Mutation check (cookbook section 8):** apply one at a time, run `npm test`, report CAUGHT or SURVIVED, then revert:
  - [x] Swap `sin` and `cos` in the latitude terms.
  - [x] Flip the sign of the z term.

  Results (run 2026-12-04, `geo.ts` restored afterwards and identical to git):

  | Mutation | Result | Tests failing (of 8) |
  |---|---|---|
  | M1 swap sin/cos in the latitude terms | CAUGHT | 7 |
  | M2 swap sin/cos in the longitude terms | CAUGHT | 6 |
  | M3 flip the sign of longitude | CAUGHT | 3 |
  | M4 flip the sign of the z term | CAUGHT | 3 |
  | M5 drop the altitude term | CAUGHT | 1 |
  | M6 remove the latitude range check | CAUGHT | 1 |

  M5 and M6 are each caught by a single test. That is enough today; F004 adds more altitude cases through the marker test.
- **Red first:** the lon 270 test passed immediately, as expected: it is a characterisation test that pins existing behaviour, not a driver for new code. The mutation check shows the suite does turn red when the formula is wrong.

## Implementation ideas (optional)
Nothing to build. Run the mutation check manually and paste the results into this spec.

## Open questions and dependencies
- None.
