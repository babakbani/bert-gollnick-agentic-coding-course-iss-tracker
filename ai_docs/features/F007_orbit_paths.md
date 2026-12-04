# F007: Orbit paths

**Status:** Draft
**Created:** 2026-12-04
**Related specs:** F002, F003, F004

## Goal
Show where the ISS has been (a trail of the last 90 minutes) and where it will go (the next orbit, predicted from its orbital elements), so the user sees its path round the Earth, not just a dot.

## User story
As a visitor, I want to see the ISS's recent and upcoming path so that I can tell when it will pass over places I care about.

## Current behaviour
No trail and no orbit. The API has no TLE endpoint. `satellite.js` is not installed.

Verified upstream on 2026-12-04: `https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle` returns three lines (name, line 1, line 2), epoch 26338 (December 2026).

## Requirements
- API: `GET /api/iss/tle` returns `{ name, line1, line2, fetchedAt, stale }`, cached for at least 2 hours, same stale and 503 rules as F003.
- Web: a trail line of past positions from polling, capped at 90 minutes (1080 points at 5 s); older points drop off.
- Web: a predicted path for the next 92 minutes (one orbit) from the TLE, sampled every 30 s, propagated with `satellite.js` and converted with `geo.ts`.
- Trail and prediction have different colours; the prediction is dashed.
- The predicted path refreshes when a new TLE arrives and every 10 minutes.

## Acceptance criteria
- [ ] `curl http://localhost:8081/api/iss/tle` returns the two TLE lines.
- [ ] A trail grows behind the marker and stops growing in length after 90 minutes.
- [ ] A dashed line shows the next orbit ahead of the marker.
- [ ] The marker sits on (within 1 degree of) the start of the predicted path.

## Affected files
- `services/api/src/tle.ts` (new), `services/api/tests/tle.test.ts` (new), `services/api/tests/fixtures/iss.tle` (new).
- `services/api/src/app.ts`: mount `/api/iss/tle`.
- `apps/web/src/orbit/propagate.ts` (new): wraps `satellite.js`, returns lat/lon/alt samples.
- `apps/web/src/orbit/propagate.test.ts` (new).
- `apps/web/src/orbit/trail.ts` (new): pure capped buffer.
- `apps/web/src/orbit/trail.test.ts` (new).
- `apps/web/src/scene/paths.ts` (new): three.js lines.
- `apps/web/package.json`: add `satellite.js`.

## Out of scope
- Ground track drawn on the surface (paths are drawn at orbit altitude).
- Pass predictions for a user location.

## Tests
- **Level:** unit and integration
- **Runner and location:** Vitest, `apps/web/src/orbit/*.test.ts`, `services/api/tests/tle.test.ts`
- **Cases:**
  - [ ] `parseTle(fixtureText)` returns name "ISS (ZARYA)" and lines starting with `"1 25544U"` and `"2 25544"`.
  - [ ] `parseTle("garbage")` throws.
  - [ ] TLE cache: a second request within 2 hours makes no upstream call.
  - [ ] Propagating the fixture TLE at its epoch gives a position within 50 km of a saved reference (lat, lon, alt recorded once from an independent tool and hard-coded in the test).
  - [ ] Propagated altitude over one orbit stays between 400 and 440 km.
  - [ ] `predictOrbit(tle, start, 92 min, 30 s)` returns 185 samples.
  - [ ] The trail buffer with cap 1080 holds 1080 points after 1100 pushes, oldest dropped first.
- **Red first:** `parseTle`, the trail cap and the sample-count tests.
- **Visual check:** trail and dashed prediction look right in the browser.

## Implementation ideas (optional)
`satellite.twoline2satrec`, `satellite.propagate`, `satellite.gstime`, `satellite.eciToGeodetic`, then degrees and km into `latLonToVector3`. Build lines with `BufferGeometry` and update positions in place.

## Open questions and dependencies
- **New dependency:** `satellite.js` (MIT licence). The cookbook names it, but its rules say to ask before adding. Approve?
- Reference position for the 50 km test: which independent tool (for example the CelesTrak website or Heavens-Above) should we record it from?
- Depends on F003 (cache pattern) and F004 (polling for the trail).
