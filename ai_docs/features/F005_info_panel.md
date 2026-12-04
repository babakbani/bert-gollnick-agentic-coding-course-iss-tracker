# F005: Info panel

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F003, F004, F006

## Goal
A small panel shows the ISS's latitude, longitude, altitude, speed, whether it is in daylight or eclipsed, and when the data was last updated, so the 3D view comes with exact numbers.

## User story
As a visitor, I want to read the ISS's exact position and speed so that I understand what I am looking at.

## Current behaviour
`apps/web/index.html` has a `#hud` div with the title and a `#status` span (API health). `apps/web/src/style.css` styles it. No ISS data is shown.

## Requirements
- Plain HTML and CSS panel (no UI framework), top right, readable on dark backgrounds.
- Fields: Latitude, Longitude, Altitude (km), Speed (km/h), Sunlight (Daylight or Eclipsed), Last updated (local time, HH:MM:SS).
- Latitude and longitude: 2 decimals with N/S and E/W (e.g. `51.50° N`, `0.13° W`).
- Altitude: whole kilometres with thousands separator (e.g. `418 km`).
- Speed: whole km/h with thousands separator (e.g. `27,582 km/h`).
- Values update in place on each poll (no flicker, no layout shift).
- Before the first data arrives, fields show a placeholder: `...`.
- Formatting uses a fixed locale (`en-US`) so tests are stable.

## Acceptance criteria
- [ ] The panel shows all six fields within 5 s of load.
- [x] Lat/lon show 2 decimals with hemisphere letters.
- [x] Speed shows a thousands separator.
- [x] `visibility: "eclipsed"` shows "Eclipsed".
- [ ] The panel is readable at a window width of 375 px.

## Affected files
- `apps/web/src/ui/format.ts` (new): pure formatting functions.
- `apps/web/src/ui/format.test.ts` (new).
- `apps/web/src/ui/infoPanel.ts` (new): creates the panel DOM and `update(position)`.
- `apps/web/index.html`: panel container.
- `apps/web/src/style.css`: panel styles.
- `apps/web/src/main.ts`: call `update()` from the poll callback.

## Out of scope
- Stale and error states (F006).
- Unit switching (miles, mph).
- Astronaut list (F010).

## Tests
- **Level:** unit
- **Runner and location:** Vitest, `apps/web/src/ui/format.test.ts`
- **Cases:**
  - [x] `formatLat(51.5074)` is `"51.51° N"`; `formatLat(-33.8688)` is `"33.87° S"`; `formatLat(0)` is `"0.00° N"`.
  - [x] `formatLon(-0.1278)` is `"0.13° W"`; `formatLon(151.2093)` is `"151.21° E"`.
  - [x] `formatSpeed(27582.448787559)` is `"27,582 km/h"`.
  - [x] `formatAltitude(418.01742960966)` is `"418 km"`; `formatAltitude(1234.6)` is `"1,235 km"`.
  - [x] `formatVisibility("daylight")` is `"Daylight"`; `formatVisibility("eclipsed")` is `"Eclipsed"`; an unknown value is `"Unknown"`.
  - [x] `formatTime(new Date(2026, 11, 4, 9, 5, 7))` is `"09:05:07"`.
- **Red first:** all format tests.
- **Visual check:** panel layout at desktop and 375 px widths.

## Implementation ideas (optional)
Create the field elements once and set `textContent` on updates. Use `Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })`.

## Open questions and dependencies
- Depends on F003 and the polling client from F004.

## Implementation notes
- Visual checks: panel layout at desktop and 375 px widths.
