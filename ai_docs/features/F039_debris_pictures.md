# F039: Better pictures for debris and dead satellites

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F015, F017, F020, F026, F030, F037

## Goal
The hover card no longer shows a rock for debris, because the debris is not rock: it is pieces of broken-up satellites. Debris gets cartoon pictures of satellite wreckage, and satellites that no longer work get their own "dead satellite" picture.

## User story
As a visitor hovering dots around the Earth, I want the picture to show what the object really is so that I understand that space debris is broken satellites, not rocks.

## Current behaviour
- `cardIcon(type)` in `apps/web/src/identify.ts` (F030) picks one of three pictures by catalogue type: `PAY` gives a satellite, `R/B` a rocket stage, `DEB` and `UNK` a rock.
- **What the Debris layer holds** (live data, 2026-12-08, 2,683 objects):
  - 2,680 have type `DEB`: fragments of the satellites Fengyun 1C, Cosmos 2251, Iridium 33 and Cosmos 1408. They all show the rock.
  - 3 have type `PAY`: what is left of Fengyun 1C, Cosmos 2251 and Iridium 33 themselves. They show the same picture as a working satellite.
  - None are rocket stages. Those are in the Satellites layer, mostly in "Brightest" (89 of 155).
- "Brightest" also has 11 satellites with the status "Inactive", shown as working satellites.
- The catalogue gives a fragment's radar size, but not which part of the satellite it was.

## Requirements
- **Choosing the picture (pure):** `cardIcon` gets the whole object (`name`, `type`, `opsStatus`, `rcsM2`, `noradId`) instead of only its type. The first matching row wins:

| Object | Picture | `alt` text |
|---|---|---|
| No type | none, as today | |
| `R/B` | `rocket` (as today) | Rocket stage |
| `PAY` with status `-` (inactive) or `D` (decayed) | `dead` | Dead satellite |
| `PAY` from one of the four debris clouds (`debrisSource(name)`, F037) | `dead` | Dead satellite |
| Any other `PAY` | `satellite` (as today) | Satellite |
| `DEB`, radar size medium or large (0.1 m² or more, F020) | `wreck` | Debris |
| Any other `DEB` | `panel`, `plate` or `foil` | Debris |
| `UNK` and any other type | `rock` (as today) | Unknown object |

- **Small fragments:** about 98% of the debris is small or has no known radar size, so one picture would be repetitive again. The catalogue number decides: `noradId % 3` gives 0 `panel`, 1 `plate`, 2 `foil`. A piece always has the same picture. Without a number it is `plate`.
- **Honest wording:** which of the three small pictures a fragment gets is only for variety. The `alt` text therefore says "Debris" and never names a part.
- **Unknown status is not dead:** a `PAY` with an empty status ("Status not published") stays a normal satellite, unless it belongs to a debris cloud.
- **Five new pictures**, in the style of the existing ones (32 x 32 px PNG, transparent background, dark outline, the same palette), in `apps/web/public/icons/`, drawn by `scripts/make-card-icons.py`:
  - `card-dead.png`: the F030 satellite in grey, with one solar panel snapped off and a bent dish.
  - `card-wreck.png`: a torn half of a satellite body, with a stub of a solar panel.
  - `card-panel.png`: a broken piece of blue solar panel with a jagged edge.
  - `card-plate.png`: a bent grey metal plate with rivet holes.
  - `card-foil.png`: a crumpled piece of gold insulation foil.
- **Motion:** the four debris pictures turn like the rock does today, once every 6 s. The dead satellite tumbles slowly, once every 10 s, because nobody steers it any more. All are still with `prefers-reduced-motion: reduce`.
- **Instant display:** the new pictures are loaded once at the start, like the others.

## Acceptance criteria
- [x] Hovering several debris dots shows different pieces of wreckage, and never a rock.
- [x] Hovering the same piece again, also after a reload, shows the same picture.
- [x] Hovering an inactive satellite in "Brightest" shows the dead satellite, tumbling slowly.
- [x] Working satellites and rocket stages look as before.
- [x] All pictures are sharp, easy to tell apart at 64 px, and clearly one set.
- [x] With reduced motion on, all pictures are still.
- [x] The network tab shows each picture loaded once at the start.
- [x] Typecheck and the full test suite are green.

## Affected files
- `scripts/make-card-icons.py`: five new drawings.
- `apps/web/public/icons/card-dead.png`, `card-wreck.png`, `card-panel.png`, `card-plate.png`, `card-foil.png` (new, generated).
- `apps/web/src/identify.ts`: `cardIcon`, `CARD_ICONS`, and an optional `noradId` in `CardInput`.
- `apps/web/src/identify.test.ts`: cases below. The F030 cases change to the new input; the expected picture changes only for `DEB`, and the rock's `alt` becomes "Unknown object".
- `apps/web/src/ui/objectCard.ts`: passes the whole object to `cardIcon`.
- `apps/web/src/ui/cardIcons.test.ts`: the file checks cover the five new pictures.
- `apps/web/src/style.css`: the animations for the new pictures.
- `apps/web/src/main.ts`: no change, it already loads every picture in `CARD_ICONS`.

## Out of scope
- Changing the card's text (F026, F036).
- Pictures per satellite family, such as Starlink or GPS, or per debris cloud.
- Showing pictures instead of dots on the globe.
- The drop or bounce animation for debris, now proposed as F040 (F038 still calls it F039).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/identify.test.ts`, `apps/web/src/ui/cardIcons.test.ts`
- **Cases:**
  - [x] **Debris is not a rock:** `cardIcon` for `{ name: 'FENGYUN 1C DEB', type: 'DEB', rcsM2: 0.02 }` is `'panel'` with `noradId: 30000`, `'plate'` with `30001`, `'foil'` with `30002`, and `'plate'` without a number.
  - [x] The same debris with `noradId: 30000` is `'wreck'` with `rcsM2: 0.1` and with `rcsM2: 2`, and `'panel'` with `rcsM2: 0.09` and with `rcsM2: null`.
  - [x] `{ name: 'SEASAT 1', type: 'PAY', opsStatus: '-' }` is `'dead'`; with `opsStatus: 'D'` it is also `'dead'`.
  - [x] `{ name: 'COSMOS 2251', type: 'PAY', opsStatus: '' }` is `'dead'` (it broke up, although its status is empty).
  - [x] `{ name: 'COSMOS 1536', type: 'PAY', opsStatus: '' }` and `{ name: 'STARLINK-1008', type: 'PAY', opsStatus: '+' }` are `'satellite'`.
  - [x] `{ name: 'SL-3 R/B', type: 'R/B' }` is `'rocket'`; `{ name: 'X', type: 'UNK' }` is `'rock'`; without a type, or with `type: null`, it is `null`.
  - [x] `CARD_ICONS` has the `src` and `alt` from the table for all eight pictures, for example `CARD_ICONS.foil` is `{ src: '/icons/card-foil.png', alt: 'Debris' }`.
  - [x] Each of the five new files is a 32 x 32 PNG under 4 KB.
  - [x] `style.css` has an animation rule for `dead`, `wreck`, `panel`, `plate` and `foil`.
- **Red first:** the debris, dead satellite and file cases.
- **Visual check:** all eight pictures side by side at 64 px on the card background, then hovering in the app.

## Implementation ideas (optional)
- The drawing script already has `rect`, `box`, `disc` and an automatic `outline`. Clearing pixels before the outline is drawn gives jagged, torn edges.
- Reuse the script's gold, panel blue and grey colours, so the wreckage clearly comes from the same cartoon satellite.

## Open questions and dependencies
- None blocking. The look of the pictures can be adjusted after a first version.
- Depends on F030 (card pictures), F020 (radar size bands) and F037 (`debrisSource`), which is built but not yet committed.

## Implementation notes (2026-12-08)
- Checked in headless Chrome: debris shows `panel`, `plate`, `foil` and `wreck`, never the rock; all eight pictures are loaded once at the start.
- An inactive satellite in "Visible by eye" (Midori II) shows the dead satellite, checked in headless Chrome with F036.
- Fixed on the way: the F030 reduced-motion rule never worked, because the animation rules per picture are more specific. It now has `!important`, and the browser check shows no animation.
