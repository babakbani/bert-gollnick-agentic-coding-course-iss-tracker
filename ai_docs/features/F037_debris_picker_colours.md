# F037: Debris picker with colour-coded clouds

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F011, F014, F015, F016, F017, F019, F020, F034

## Goal
The user can choose which debris cloud to show from a drop-down next to the Debris button, like the satellite picker. Each cloud has its own colour, on the globe and in the drop-down, so it is clear which event each dot comes from.

## User story
As a visitor looking at space debris, I want to pick a debris cloud and recognise it by colour so that I can see where the pieces of each break-up are now.

## Current behaviour
- The Debris button (F015) loads one API group, `debris`, and shows everything in one colour (`--debris`, `#e0705f`). There is no picker.
- That group combines four CelesTrak groups (`SATELLITE_GROUPS` in `services/api/src/satellites.ts`): Fengyun 1C, Cosmos 2251, Iridium 33 and Cosmos 1408.
- `debrisOrigin(name)` in `apps/web/src/identify.ts` already recognises these clouds by name for the hover card (F017).
- The satellite picker (F016) is a plain `<select>` made by `toolbar.addPicker`, shown only while Satellites is on. Some browsers, notably on macOS and phones, ignore colours inside a plain `<select>` list.
- `createObjectPoints` in `apps/web/src/scene/objectPoints.ts` gives each layer one colour. Dot size can already differ per object (F020).

## Requirements
- **Choices, in this order:**

| Id | Label | Name starts with | Colour token | Colour |
|---|---|---|---|---|
| `all` | All debris | any | none | all four colours |
| `fengyun-1c` | Fengyun 1C (2007) | `FENGYUN 1C` | `--debris` | `#e0705f` (coral, as today) |
| `cosmos-2251` | Cosmos 2251 (2009) | `COSMOS 2251` | `--debris-cosmos-2251` | `#f08bd0` (pink) |
| `iridium-33` | Iridium 33 (2009) | `IRIDIUM 33` | `--debris-iridium-33` | `#7ddc8a` (green) |
| `cosmos-1408` | Cosmos 1408 (2021) | `COSMOS 1408` | `--debris-cosmos-1408` | `#b79bff` (violet) |

- **Default and memory:** "All debris" is the default, so the same objects show as today. The choice is saved in `localStorage` under `iss-tracker.debris-source`. Unknown values or blocked storage fall back to `all`.
- **Cloud by name (pure):** `debrisSource(name)` returns the cloud id, or `null` for any other name, ignoring upper and lower case. An object without a known cloud appears only in "All debris", in the `--debris` colour.
- **Filtering happens in the browser:** the app already downloads all four clouds together, so changing the choice makes no new request. Only the chosen objects are sent to the worker, drawn and available for hovering.
- **No mixed-up dots:** after a change, worker replies calculated for the previous choice are ignored, so a dot never gets another object's colour, size or hover card.
- **Colours on the globe:** each debris dot has its cloud's colour. Size still shows the radar size (F020). Satellites stay blue. All debris remains one draw call.
- **Colours in the drop-down:** a small menu, not a plain `<select>`, so the colours show in every browser. Each choice has a coloured dot and its label; "All debris" shows all four dots. The closed button shows the current choice the same way.
- **Keyboard and screen readers:** the menu opens with Enter or Space, arrow keys move between choices, Escape closes it, and focus returns to the button. The labels carry the meaning too, so colour is never the only clue.
- **When it shows:** only while Debris is on, right after the Debris button. On phones (F019) it opens fully on screen and is not cut off by the scrolling toolbar.

## Acceptance criteria
- [x] Turning on Debris shows the picker; turning it off hides it and closes its menu.
- [x] "All debris" shows four colours at once; each other choice shows only that cloud, in the colour shown in the menu.
- [x] Hovering a dot after changing the choice shows a card for the right cloud.
- [x] Changing the choice makes no new `/api/satellites` request (network tab).
- [x] The choice is still selected after a reload.
- [ ] The menu works with the keyboard alone, and shows its colours in Chrome on Windows and on macOS.
- [x] With Debris and Satellites both on, the toolbar does not cover the title at about 1,400 px wide (F034), and the menu is fully visible at 440 x 956.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/debrisSources.ts` (new, pure): `DEBRIS_SOURCES`, `debrisSource`, `filterDebris`, `loadDebrisSource`, `saveDebrisSource`.
- `apps/web/src/debrisSources.test.ts` (new): cases below.
- `apps/web/src/data/objectLayer.ts`: optional filter and colour per object; ignore outdated worker replies.
- `apps/web/src/orbit/satWorker.ts`: return the load number with each reply, so outdated replies can be recognised.
- `apps/web/src/scene/objectPoints.ts`: optional colour per dot.
- `apps/web/src/scene/objectPoints.test.ts` (new): the colour case below.
- `apps/web/src/ui/toolbar.ts`: the colour menu.
- `apps/web/src/main.ts`: wiring, and showing or hiding the picker with the layer.
- `apps/web/src/style.css`: the three new colour tokens and the menu style.
- `apps/web/src/ui/theme.test.ts`: the token cases below.

## Out of scope
- **The drop or bounce animation when debris appears.** It is a separate change to how dots move and gets its own spec, proposed as F038.
- More debris clouds or other CelesTrak groups; any change to the API.
- Colour-coding satellites, or restyling the satellite picker.
- Choosing several clouds at once, other than "All debris".

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/debrisSources.test.ts`, `apps/web/src/scene/objectPoints.test.ts`, `apps/web/src/ui/theme.test.ts`
- **Cases:**
  - [x] `DEBRIS_SOURCES` ids are `['all', 'fengyun-1c', 'cosmos-2251', 'iridium-33', 'cosmos-1408']`, in that order.
  - [x] `debrisSource('FENGYUN 1C DEB')` is `'fengyun-1c'`, `debrisSource('COSMOS 2251 DEB')` is `'cosmos-2251'`, `debrisSource('iridium 33 deb')` is `'iridium-33'`, `debrisSource('COSMOS 1408 DEB')` is `'cosmos-1408'`.
  - [x] `debrisSource('COSMOS 2252 DEB')` and `debrisSource('')` are `null`.
  - [x] For objects named `FENGYUN 1C DEB`, `IRIDIUM 33 DEB` and `MYSTERY DEB`: `filterDebris(objects, 'all')` keeps all three in order; `'iridium-33'` keeps only the second; `'cosmos-1408'` gives `[]`.
  - [x] Saving `'iridium-33'` and loading it gives `'iridium-33'`; a missing value, `'nonsense'` and storage that throws all load as `'all'`.
  - [x] `createObjectPoints` with colours per dot: after updating two dots with colours `[1, 0, 0, 0, 1, 0]`, the geometry's `color` attribute holds those six numbers and the material has `vertexColors` on.
  - [x] `style.css` defines the four tokens with the values in the table, and each has at least 3:1 contrast with `--bg` (measured: 6.2, 8.7, 11.6 and 8.5).
- **Red first:** the `debrisSource`, `filterDebris` and token cases.
- **Visual check:** the acceptance criteria above, including switching quickly between choices while hovering and at 3600x.

## Implementation ideas (optional)
- A button with the browser's built-in `popover` attribute opens above everything else, so the scrolling phone toolbar cannot cut it off. Radio inputs inside it give arrow-key support for free.
- Number each `load` message; the worker copies the number into its replies, and `objectLayer.ts` drops replies with an older number.
- With `vertexColors`, set the material's own colour to white, because three.js multiplies the two.

## Open questions and dependencies
- Decided (2026-12-08): coral, pink, green and violet. They avoid the satellites' blue and the ISS trail's amber.
- Depends on F015 (debris layer), F016 (picker pattern) and F020 (dot sizes).

## Implementation notes (2026-12-08)
- Checked in headless Chrome on Windows against the Docker build with live data: keyboard, mouse, saved choice after a reload, no new request, hover cards per cloud, and the layout at 440, 800, 1,100, 1,280, 1,424, 1,440 and 1,600 px wide.
- Still to check by eye: the menu colours on macOS (the one unticked criterion), and switching quickly between choices at 3600x.
- Live counts that day: Fengyun 1C 1,991, Cosmos 2251 582, Iridium 33 108, Cosmos 1408 only 2, because nearly all of its pieces have already burned up. The numbers include the original satellite of the first three clouds, which CelesTrak lists in the same groups.
- The dots keep the objects they were drawn for until the first reply for the new choice arrives, so hovering is right during the change too. This also covers switching satellite groups.
- Added for the wider toolbar: up to 1,500 px wide the buttons sit closer together, and the toolbar scrolls inside itself when it is still too wide (below about 1,250 px with both pickers showing). Button labels no longer wrap.
