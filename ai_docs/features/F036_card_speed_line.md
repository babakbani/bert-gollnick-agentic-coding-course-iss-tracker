# F036: Speed on its own line on the hover card

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-06
**Related specs:** F017, F021, F026, F028, F030, F032

## Goal
Every hover card, for satellites, rocket stages and debris alike, shows the object's speed on its own clearly labelled line, for example "Speed 27,600 km/h", so it is easy to spot and compare.

## User story
As a visitor hovering dots around the Earth, I want to see how fast each satellite or piece of debris is going so that I can compare them with the ISS and with each other.

## Current behaviour
- `cardLines(o)` in `apps/web/src/identify.ts` (F026) already works out a speed with `orbitalSpeedKmh(periodMin, nowAltitudeKm)`, but puts it unlabelled at the end of the altitude line: `Altitude 350 to 356 km · Now 352 km · 27,700 km/h`. Users miss it (user request 2026-12-06).
- The speed is only shown when the catalogue gave an orbit period (`periodMin`, F026). Objects without one get no speed at all.
- Every hovered object already carries its TLE (`line1`, `line2` in `SpaceObject`, `apps/web/src/data/satellitesClient.ts`), and `periodFromTle(line2)` in `apps/web/src/orbit/simIss.ts` (F028) turns the TLE's mean motion into a period in minutes.

## Requirements
- **Own line:** the speed moves to its own line, right after the altitude line: `Speed 27,700 km/h` (rounded to the nearest 100 km/h, thousands separator, as today). The altitude line no longer ends with the speed.
- **Every object gets a speed:** the period used for the speed is `periodMin` from the catalogue when there is one, else the period from the object's TLE (`periodFromTle(line2)`). Only when neither exists is the speed line left out.
- **Same maths:** the speed still comes from `orbitalSpeedKmh(period, nowAltitudeKm)`, so it is the speed at the object's current height when that is known, else its average speed.
- **Pure:** `cardLines` gets an optional `line2` in `CardInput`; the choice of period is a small pure helper `cardPeriodMin(o)` in `identify.ts`.
- The card stays within F026's line budget: the speed line replaces nothing but adds one line, so the longest card goes from 7 to 8 text lines. The picture (F030) and the readable background (F032) are unchanged.
- The ISS info panel (F005) is unchanged; this is the hover card only.

## Acceptance criteria
- [ ] Hovering a Starlink, a GPS satellite, a rocket stage and a debris piece shows a "Speed … km/h" line on each card.
- [ ] Low objects (around 400 to 600 km) show about 27,000 to 27,700 km/h; GPS satellites (about 20,200 km up) about 14,000 km/h.
- [x] The altitude line ends with "Now … km", without a speed.
- [ ] The card still fits on screen near the window edges.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/identify.ts`: `cardPeriodMin`, `line2` in `CardInput`, the new speed line in `cardLines`.
- `apps/web/src/identify.test.ts`: cases below; the F026 card test is updated to the new layout (expected lines change, nothing is removed or loosened).
- `apps/web/src/orbit/simIss.ts`: no change (its `periodFromTle` is reused).

## Out of scope
- A live speed from frame-to-frame movement of the dot.
- Showing speed in other units (mph, km/s).
- Any change to the ISS info panel.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/identify.test.ts`
- **Cases** (speeds hand-checked with the vis-viva formula, Earth radius 6,371 km, as in the existing F026 references):
  - [x] STARLINK-1008 with `periodMin: 91.5, nowAltitudeKm: 352` gives the lines `…`, `'Altitude 350 to 356 km · Now 352 km'`, `'Speed 27,700 km/h'`, `'Orbits every 91.5 min · Inclination 53.1°'` (speed now on its own line, after the altitude line).
  - [x] **Fallback to the TLE:** a debris object with no `periodMin` and the ISS TLE line 2 `'2 25544  51.6304 179.5108 0007349  93.6267 266.5563 15.49706978598087'` (period 92.92 min) and `nowAltitudeKm: 420` shows `'Speed 27,600 km/h'` (27,590 rounded).
  - [x] `cardPeriodMin({ periodMin: 91.5, line2: <ISS line 2> })` is `91.5` (the catalogue wins).
  - [x] `cardPeriodMin({ line2: <ISS line 2> })` is `92.9208` (within 0.001).
  - [x] `cardPeriodMin({})` and `cardPeriodMin({ line2: 'garbage' })` are `null`, and such a card has no line starting with `Speed`.
- **Red first:** the STARLINK layout case and the TLE fallback case.
- **Visual check:** hover a Starlink, a GPS satellite, a rocket stage and a debris piece.

## Implementation ideas (optional)
- `card.show({ ...obj, nowAltitudeKm })` in `apps/web/src/main.ts` already passes the whole `SpaceObject`, `line2` included, so `main.ts` needs no change once `CardInput` has `line2`.
- `periodFromTle` reads columns 53 to 63 of line 2 (mean motion in revolutions per day); a garbled line gives `null`.

## Open questions and dependencies
- Decided (2026-12-06): speed on its own labelled line, with a fallback so every object gets one. The fallback uses the object's own orbit data (TLE), which gives the same speed as its live positions without extra work per frame.
- Depends on F026 (card layout, `orbitalSpeedKmh`) and F028 (`periodFromTle`).

## Implementation notes (2026-12-08)
- Checked in headless Chrome with live data: a debris piece (26,800 km/h at 884 km), a rocket stage (26,600 km/h at 968 km), a satellite (27,200 km/h at 626 km) and a dead satellite (26,900 km/h at 795 km) all have the line.
- Still to check by eye: a Starlink and a GPS satellite, and the one line taller card near the window edges.
