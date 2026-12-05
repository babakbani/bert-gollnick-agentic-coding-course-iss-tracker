# F027: Time zones layer

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05 (revised the same day: real borders from Natural Earth)
**Related specs:** F001, F002, F009, F011, F021, F024, F028

## Goal
The user can switch on the world's real time zones drawn on the globe from pole to pole, each labelled with its UTC offset and current local time, so they can see what time it is wherever the ISS is flying over.

## User story
As a visitor, I want to see the time zones on the globe so that I know what time it is for the people under the ISS right now.

## Current behaviour
No time zones are shown. The Earth is fixed in the scene and lat/lon map to scene coordinates with `latLonToVector3` in `apps/web/src/geo.ts` (lat 0 / lon 0 on +X, North Pole on +Y, lon 90E on -Z). Layers are toggled in the toolbar (F011, `apps/web/src/layers.ts`).

## Data source (checked 2026-12-05)
Natural Earth `ne_10m_time_zones.geojson` (https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_time_zones.geojson): 3.5 MB, 120 features covering land and sea from pole to pole, 155,007 border points, property `zone` (UTC offset in hours, including fractions such as 5.5 and 5.75). Licence: public domain, no credit needed (Natural Earth `LICENSE.md`).

## Requirements
- **Prepared data file:** `scripts/prepare-timezones.py` (Python standard library only) turns the GeoJSON into `apps/web/public/data/time_zones.json`: features grouped by `zone`; each ring as a flat `[lon, lat, lon, lat, ...]` list rounded to 2 decimals (about 1 km), consecutive duplicate points dropped; one label anchor per zone (the area-weighted centre of its largest polygon). The source URL and licence are written into the file. The prepared file and the script are committed; the original GeoJSON is not.
- **Performance:** the file is fetched only the first time the layer is turned on, then kept. All borders are one `LineSegments` draw call. Target: prepared file under 1.5 MB.
- **New layer** `timeZones`, label "Time zones", **off by default**, saved like the other layers, placed right after Day/night. Not a heavy layer (F019).
- **Borders:** every zone outline drawn just above the surface (radius 1.003), `--muted` at 35% opacity. The globe hides borders on the far side.
- **Labels:** one label per distinct offset at its anchor, e.g. `UTC+2 · 14:05`, `UTC-3:30 · 08:35`, `UTC+5:45 · 17:50`, `UTC · 12:05`. 24-hour time from the app clock (F028 when built, else the real time), updated once a minute. HTML labels like F021's: same size on screen, hidden on the far side of the globe and when they would overlap (larger zones win).
- **Loading and errors:** while loading, the button shows a busy state; if the file cannot be loaded, the button is marked failed with the reason as tooltip (like F015/F016) and nothing is drawn.
- **Pure core:** ring-to-segment conversion, label text and far-side test are pure functions, unit tested without three.js.

## Acceptance criteria
- [ ] Turning on Time zones draws the real zone borders from pole to pole (India, Nepal and China visibly differ from straight 15° slices); turning it off hides them and the labels.
- [ ] Labels show each offset with the current local time and change on the minute.
- [ ] Borders and labels behind the globe are not visible.
- [ ] The data file is requested only after the layer is first turned on (network tab).
- [x] The prepared file is under 1.5 MB.
- [x] Typecheck and the full test suite are green.

## Affected files
- `scripts/prepare-timezones.py` (new), `apps/web/public/data/time_zones.json` (new, generated).
- `apps/web/src/timeZones.ts` (new, pure): `ringToSegments`, `zoneLabel`, `formatOffset`, `facesCamera`, `parseTimeZones`.
- `apps/web/src/timeZones.test.ts` (new).
- `apps/web/src/scene/timeZones.ts` (new): loading, borders and labels.
- `apps/web/src/layers.ts`, `apps/web/src/layers.test.ts`: the `timeZones` key.
- `apps/web/src/main.ts`, `apps/web/index.html`, `apps/web/src/style.css`: wiring and label style.
- `README.md`: the data source and its licence.

## Out of scope
- Daylight saving time (Natural Earth zones are standard time).
- Zone names or country lists on hover.
- Showing the local time under the ISS in the info panel.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/timeZones.test.ts`, `apps/web/src/layers.test.ts`
- **Cases:**
  - [x] `formatOffset(2)` is `"UTC+2"`, `formatOffset(-3.5)` `"UTC-3:30"`, `formatOffset(5.75)` `"UTC+5:45"`, `formatOffset(0)` `"UTC"`.
  - [x] `zoneLabel(2, 2026-12-05 12:05 UTC)` is `"UTC+2 · 14:05"`; `zoneLabel(-5, same)` is `"UTC-5 · 07:05"`; `zoneLabel(5.75, same)` is `"UTC+5:45 · 17:50"`.
  - [x] `zoneLabel(12, 2026-12-05 23:30 UTC)` is `"UTC+12 · 11:30"` (wraps past midnight).
  - [x] `ringToSegments([0, 0, 90, 0, 0, 90], 1)` gives 3 segments (closing the ring) and its first point is `[1, 0, 0]` and second `[0, 0, -1]` (project convention, within 1e-9).
  - [x] `facesCamera([1, 0, 0], [5, 0, 0])` is `true`; `facesCamera([-1, 0, 0], [5, 0, 0])` is `false`.
  - [x] `parseTimeZones` rejects data without a `zones` array (throws) and accepts a minimal valid file.
  - [x] `DEFAULT_LAYERS.timeZones` is `false`; an older saved state without it loads it as `false`.
- **Red first:** `formatOffset`, `zoneLabel`, `ringToSegments` and `facesCamera`.
- **Visual check:** turn the layer on, rotate around the globe, look at India and Nepal, wait for a minute change.

## Implementation ideas (optional)
- Build `ringToSegments` on `latLonToVector3` from `geo.ts`, so the borders follow the pinned coordinate convention.
- Hand-check the area-weighted centre on one zone before trusting the script.

## Open questions and dependencies
- Depends on F011 (layers), F021 (label approach), F024 (toolbar order) and F028 (app clock, optional).

## Implementation notes (2026-12-05)
- The prep script also drops points closer than 0.05 degrees (about 5 km): 155,007 points became 75,397, the file 953 KB (339 KB with gzip from nginx). Without it the file was 1.8 MB.
- `toolbar.setBusy` added for the loading state (`aria-busy`, dimmed button).
- Existing tests that list every layer were extended with `timeZones: false` / `true` (no assertion removed).
- Labels use the app clock (F028), so they follow sped-up time.
- Unticked acceptance criteria are visual: check them in the browser.
