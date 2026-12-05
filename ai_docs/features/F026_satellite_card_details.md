# F026: Richer satellite hover card

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F014, F016, F017, F020, F021

## Goal
Hovering a satellite shows a short profile: its name, who owns and runs it, what it is for, when it was launched, whether it is still active or has been decommissioned, and how fast it is going, so each dot becomes a real object with a story.

## User story
As a visitor exploring the satellites, I want to see what a satellite is for, who runs it and whether it still works so that I understand what all these objects are doing up there.

## Current behaviour
`cardLines` in `apps/web/src/identify.ts` (F017, F020, F021) builds up to five lines, for example for STARLINK-1008:
1. `STARLINK-1008 · SpaceX · United States` (name, operator from a name-prefix list, country from SATCAT `OWNER`)
2. `Payload · Partially operational · Launched 11 Nov 2019` (SATCAT `OBJECT_TYPE`, `OPS_STATUS_CODE`, `LAUNCH_DATE`)
3. `Altitude 350 to 356 km · Now 352 km · Inclination 53.1° · Radar size ...`
4. Debris origin, for known debris clouds.

Gaps, checked against live data (`/api/satellites?group=brightest`, 155 objects, 2026-12-05): there is no "what it is for"; 116 of 155 have an empty status code, shown as "Status unknown", including the 89 rocket bodies, which are never active; there is no speed. SATCAT has a `PERIOD` column (minutes per orbit) that `parseSatcatCsv` in `services/api/src/satellites.ts` does not keep.

## Requirements
- **Card layout for payloads** (satellites), one fact per line, unknown parts left out:
  1. **Name** (bold).
  2. **Who:** operator and country, e.g. `SpaceX · United States`.
  3. **What for:** purpose, e.g. `Communications (internet)`.
  4. **Status and age:** e.g. `Active · Launched 11 Nov 2019`.
  5. **Orbit:** e.g. `Altitude 350 to 356 km · Now 352 km · 27,700 km/h`.
  6. **Orbit details:** e.g. `Orbits every 91.5 min · Inclination 53.1°`.
- **Rocket bodies and debris** keep a shorter card: name and country; `Spent rocket stage` or `Debris`; launch date; the orbit lines; radar size (F020) and the debris origin as today. No active/inactive status for them.
- **Purpose (pure, web):** `purposeFor(name, type)` from name rules, first match wins:
  - `STARLINK`, `ONEWEB`, `KUIPER` → `Communications (internet)`
  - `IRIDIUM`, `GLOBALSTAR`, `ORBCOMM` → `Communications (phone and data)`
  - `INTELSAT`, `SES`, `EUTELSAT`, `ASTRA`, `TDRS` → `Communications (TV, relay)`
  - `GPS`, `NAVSTAR`, `GALILEO`, `GLONASS`, `BEIDOU` → `Navigation`
  - `NOAA`, `GOES`, `METOP`, `METEOR`, `HIMAWARI`, `FENGYUN` (not debris) → `Weather`
  - `LANDSAT`, `SENTINEL`, `WORLDVIEW`, `PLANET`/`FLOCK` → `Earth observation`
  - `ISS`, `TIANGONG`, `CSS` → `Crewed space station`
  - `HST`, `HUBBLE` → `Space telescope`
  - type `R/B` → `Spent rocket stage`; type `DEB` → `Debris`
  - anything else → no purpose line.
- **Status wording (pure):** `statusLabel` changes to plain words: `+` Active, `-` Inactive (decommissioned or failed), `P` Partly active, `B` Backup, `S` Spare, `X` Extended mission, `D` Decayed, empty `Status not published`. Rocket bodies and debris show no status.
- **Speed (pure):** keep SATCAT `PERIOD` as `periodMin` (API: `SatcatEntry`, `satcat` table with a migration like F020's, `/api/satellites`). `orbitalSpeedKmh(periodMin, nowAltitudeKm?)`: with the current altitude, the vis-viva speed `sqrt(mu * (2 / r - 1 / a))`; without it, the mean speed `2 * pi * a / T`; `a` from Kepler's third law (`mu = 398600.4418 km³/s²`, Earth radius 6371 km). Shown rounded to the nearest 100 km/h with a thousands separator.
- The card stays at most 300 px wide (F017's style) and never more than 7 lines.

## Acceptance criteria
- [ ] Hovering a Starlink satellite shows its name, `SpaceX · United States`, `Communications (internet)`, status and launch date, altitude and speed, period and inclination.
- [ ] Hovering a GPS satellite shows `Navigation` and a speed near 14,000 km/h.
- [ ] Hovering a rocket body shows `Spent rocket stage` and no active/inactive status.
- [ ] A satellite with status `-` shows `Inactive (decommissioned or failed)`.
- [x] `curl "http://localhost:8081/api/satellites?group=gps"` includes `periodMin` on each object.
- [x] Typecheck and the full test suite are green.

## Affected files
- `services/api/src/satellites.ts`: `SatcatEntry.periodMin`, parse `PERIOD`.
- `services/api/src/satDb.ts`: `period` column, migration (add column, clear the SATCAT fetch time), `saveSatcat`, `loadGroups`.
- `services/api/tests/satellites.test.ts`: cases below.
- `apps/web/src/data/satellitesClient.ts`: `SpaceObject.periodMin`.
- `apps/web/src/identify.ts`: `purposeFor`, new `statusLabel` wording, `orbitalSpeedKmh`, the new `cardLines` layout.
- `apps/web/src/identify.test.ts`: cases below; the F017 STARLINK card case is updated to the new layout (a deliberate change of expected output, not a weaker test).

## Out of scope
- A new data source for purpose or operator (for example the UCS Satellite Database), see open questions.
- Photos, links or mission histories.
- Cards for the ISS marker itself (the info panel covers it).

## Tests
- **Level:** unit (API and web), plus a visual check
- **Runner and location:** Vitest, `services/api/tests/satellites.test.ts`, `apps/web/src/identify.test.ts`
- **Cases:**
  - [x] `parseSatcatCsv(fixture)`: ISS (25544) `periodMin` `92.92`; IRIDIUM 33 (24946) `100.33`; an empty `PERIOD` gives `null`.
  - [x] An older database without the `period` column gets it, and its SATCAT fetch time is cleared.
  - [x] `purposeFor("STARLINK-1008", "PAY")` is `"Communications (internet)"`; `purposeFor("NAVSTAR 81 (USA 319)", "PAY")` is `"Navigation"`; `purposeFor("NOAA 19", "PAY")` is `"Weather"`.
  - [x] `purposeFor("FENGYUN 1C DEB", "DEB")` is `"Debris"` (not Weather); `purposeFor("SL-3 R/B", "R/B")` is `"Spent rocket stage"`; `purposeFor("MYSTERY", "PAY")` is `null`.
  - [x] `statusLabel("+")` is `"Active"`; `statusLabel("-")` is `"Inactive (decommissioned or failed)"`; `statusLabel("")` is `"Status not published"`.
  - [x] `orbitalSpeedKmh(92.92)` is `27,571` (within 5); `orbitalSpeedKmh(718)` is `13,946` (within 5); `orbitalSpeedKmh(92.92, 420)` is `27,590` (within 5).
  - [x] `cardLines` for STARLINK-1008 (status `P`, period 91.5, now 352 km) is exactly: `STARLINK-1008`, `SpaceX · United States`, `Communications (internet)`, `Partly active · Launched 11 Nov 2019`, `Altitude 350 to 356 km · Now 352 km · 27,700 km/h`, `Orbits every 91.5 min · Inclination 53.1°`.
  - [x] `cardLines` for `SL-3 R/B` (type `R/B`, status empty) has `Spent rocket stage` and no status words.
  - [x] `cardLines({ name: "MYSTERY" })` is still `["MYSTERY"]`.
- **Red first:** `purposeFor`, `orbitalSpeedKmh` and the `PERIOD` parsing, then the new card layout.
- **Visual check:** hover a Starlink, a GPS satellite, a rocket body and a debris piece.

## Implementation ideas (optional)
- Keep the purpose rules as a small table like `OPERATORS` in `identify.ts`, tested through `purposeFor`.
- The speed for the STARLINK case was worked out by hand (Python, independent of the app code): `orbitalSpeedKmh(91.5, 352)` is 27,726.5 km/h, shown as `27,700 km/h`.

## Open questions and dependencies
- Decided (2026-12-05): no UCS Satellite Database. Checked: it is a free spreadsheet download, not an API; updates are paused (last release covers launches up to 1 May 2023, about 7,560 satellites); no clear reuse licence was found. Name rules only.
- Each fact stays on its own line on the card (as listed under Requirements).
- Depends on F014 (SATCAT storage), F017 (hover card), F020 (radar size), F021 (current altitude).

## Implementation notes (2026-12-05)
- The F017, F020 and F021 card tests were updated to the new one-fact-per-line layout (deliberate, as the spec says); radar size now sits on the orbit details line.
- Card line spacing loosened (gap 5 px, line height 1.35) so the lines read less bunched up.
- Live check: `/api/satellites?group=gps` returns `periodMin` for all 32 objects after the automatic migration.
- Unticked acceptance criteria are visual: check them in the browser.
