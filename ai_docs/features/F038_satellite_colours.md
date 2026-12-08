# F038: Colour-coded satellites

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F014, F015, F016, F019, F028, F034, F037

## Goal
Starlink, OneWeb, GPS and all other satellites each have their own colour, on the globe and in the Satellites drop-down. The user can tell the groups apart, also when they are shown together, and can tell them from the debris clouds.

## User story
As a visitor looking at satellites, I want each group to have its own colour so that I can see at a glance which dots are Starlink, OneWeb, GPS or something else, and which are debris.

## Current behaviour
- All satellites are one blue (`--satellite`, `#7ab8ff`), whatever group is chosen. In "All active" (about 15,800 dots) the groups cannot be told apart.
- The satellite picker (F016) is a plain `<select>` without colours, made by `toolbar.addPicker` in `apps/web/src/ui/toolbar.ts`. The debris picker (F037) already has a menu with coloured dots, `toolbar.addColourMenu`.
- `createObjectLayer` in `apps/web/src/data/objectLayer.ts` already supports a colour per object (`colorOf`, F037).
- Each satellite group is a separate download. While one is loading, `show(g)` waits for that download and ignores a newly chosen group (`loading ??= load(g)`), so the dots can end up not matching the picker.
- In the debris menu, every arrow key press applies a choice at once. With the satellite groups, that would start a download for every group passed on the way.

## Requirements
- **Four satellite kinds, recognised by name:**

| Kind | Name starts with | Colour token | Colour | Contrast on `--bg` |
|---|---|---|---|---|
| `starlink` | `STARLINK` | `--satellite-starlink` | `#b8b6b1` (soft grey-white) | 9.6 |
| `oneweb` | `ONEWEB` | `--satellite-oneweb` | `#2fe0e6` (cyan) | 12.0 |
| `gps` | `GPS ` or `NAVSTAR` | `--satellite-gps` | `#ffe14d` (yellow) | 15.0 |
| `other` | anything else | `--satellite` | `#7ab8ff` (blue, as today) | 9.4 |

- **Kind by name (pure):** `satelliteKind(name)` returns the kind, ignoring upper and lower case.
- **Same object, same colour:** the colour depends on the satellite, not on the chosen group. A Starlink is grey-white in "Starlink" and in "All active".
- **Colours in the drop-down:** the satellite picker becomes the same menu as the debris picker. The groups, their order, the default and the saved choice (`iss-tracker.satellite-group`) stay the same:

| Choice | Dots in the menu |
|---|---|
| Brightest | blue |
| GPS | yellow |
| OneWeb | cyan |
| Starlink | grey-white |
| All active | blue, yellow, cyan, grey-white |

- **Brightest is blue:** it is a mix of mostly rocket stages and older satellites, not a family with its own names, so its objects are `other`. On 2026-12-08 it held no Starlink, OneWeb or GPS satellites.
- **Different from debris:** none of the four colours is used by a debris cloud (coral, pink, green, violet) or by the ISS trail (amber).
- **The last choice wins:** when the user chooses another group while one is still loading, the dots shown in the end always belong to the last choice.
- **No needless downloads:** stepping through the menu with the arrow keys loads a group only after a pause of 300 ms. A click or tap, or closing the menu, applies the choice at once.
- **Speed:** each satellite's kind is worked out once per download, not on every position update (up to 10 a second while time is sped up). All satellites remain one draw call.

## Acceptance criteria
- [x] "All active" shows four colours at once, matching the dots in the menu.
- [x] "Starlink", "OneWeb", "GPS" and "Brightest" each show one colour, the one in the menu.
- [x] With Debris (all) and Satellites (All active) both on, satellites and debris can be told apart.
- [x] Hovering a grey-white, cyan or yellow dot shows a Starlink, OneWeb or GPS card.
- [x] Choosing "Starlink" and then quickly "GPS" ends with only GPS satellites.
- [x] Holding the down arrow from "Brightest" to "All active" requests only `group=active` (network tab).
- [x] The choice is still selected after a reload, including a choice saved before this feature.
- [x] The menu works with the keyboard alone, and is fully visible at 440 x 956.
- [ ] With both pickers showing, the toolbar fits in a 1,280 px wide window.
- [ ] "All active" at 3600x moves as smoothly as before.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/satelliteGroups.ts`: `SATELLITE_KINDS`, `satelliteKind`, and the colour tokens per group.
- `apps/web/src/satelliteGroups.test.ts`: cases below.
- `apps/web/src/data/latest.ts` (new, pure): `createLatest`, which tells whether a finished download is still the wanted one.
- `apps/web/src/data/latest.test.ts` (new): cases below.
- `apps/web/src/data/objectLayer.ts`: the last chosen group wins; colours worked out once per download.
- `apps/web/src/ui/toolbar.ts`: `addColourMenu` gets an optional delay for arrow keys; `addPicker` is removed, because nothing uses it any more.
- `apps/web/src/main.ts`: `colorOf` for the satellites layer, and the new menu.
- `apps/web/src/style.css`: three new tokens; the unused `#toolbar select` rules are removed.
- `apps/web/src/ui/theme.test.ts`: the token cases below.

## Out of scope
- New satellite groups, such as Kuiper or Qianfan; any change to the API.
- A separate colour for "Brightest" satellites inside "All active".
- Choosing several groups at once.
- Changing the debris colours or the debris menu's behaviour (F037).
- The drop or bounce animation for debris, now proposed as F039.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/satelliteGroups.test.ts`, `apps/web/src/data/latest.test.ts`, `apps/web/src/ui/theme.test.ts`
- **Cases:**
  - [x] `satelliteKind('STARLINK-1008')` is `'starlink'`, `satelliteKind('ONEWEB-0012')` is `'oneweb'`, `satelliteKind('GPS BIIR-5  (PRN 22)')` and `satelliteKind('NAVSTAR 53 (USA 175)')` are `'gps'`, `satelliteKind('starlink-1008')` is `'starlink'`.
  - [x] `satelliteKind('ATLAS CENTAUR 2')`, `satelliteKind('GPSTEST')` and `satelliteKind('')` are `'other'`.
  - [x] The groups' tokens are: `brightest` `['--satellite']`, `gps` `['--satellite-gps']`, `oneweb` `['--satellite-oneweb']`, `starlink` `['--satellite-starlink']`, `active` `['--satellite', '--satellite-gps', '--satellite-oneweb', '--satellite-starlink']`.
  - [x] `createLatest()`: after `const a = latest.start(); const b = latest.start();`, `latest.isCurrent(a)` is `false` and `latest.isCurrent(b)` is `true`, whichever finishes first.
  - [x] `style.css` defines the four tokens with the values in the table, each with at least 3:1 contrast with `--bg`.
  - [x] None of the four values is `#e0705f`, `#f08bd0`, `#7ddc8a`, `#b79bff` (debris) or `#f5a524` (accent).
  - [x] The existing F016 cases (order, default, saving and loading) still pass unchanged.
- **Red first:** the `satelliteKind`, `createLatest` and token cases.
- **Visual check:** the acceptance criteria above, especially "All active" with all debris, over the bright and the dark side of the Earth.

## Implementation ideas (optional)
- Store the colours in one array per download, in the order of the objects sent to the worker, and copy from it using the worker's `indices`.
- `show(g)` can start the new download straight away and drop an older result when it arrives. The same group must not be downloaded twice at the same time.

## Open questions and dependencies
- Decided (2026-12-08): Starlink soft grey-white, OneWeb cyan, GPS yellow, the rest blue. The first version had Starlink in white (`#f2f2f4`), which was too bright with over 10,000 dots; the grey-white gives off about half the light.
- The name rules were checked against live data on 2026-12-08. Every satellite in the Starlink (10,564), OneWeb (651) and GPS (32) groups is recognised. "All active" has 8 more GPS satellites named `NAVSTAR`, which are not in CelesTrak's list of operational GPS satellites; they are yellow too.
- Depends on F037 (colour menu, colour per dot), which is built but not yet committed.

## Implementation notes (2026-12-08)
- Checked in headless Chrome on Windows with live data: colours in "All active", the menu, quick changes of group, arrow keys, GPS hover cards, and the phone size.
- With F040's extra button, the toolbar with both pickers is 1,369 px wide. It fits from about 1,400 px; in a 1,280 px window it scrolls inside itself, as F040 allows. That is why the 1,280 px criterion is not ticked.
- Still to check by eye: how smooth "All active" is at 3600x (headless Chrome has no graphics card).
- `objectLayer.ts` also got three related fixes: a layer turned off while loading stays off, an overdue refresh no longer starts a new download every 100 ms (a failed one is retried after a minute), and when a newly chosen group fails to load, the old group's dots are hidden instead of staying under the new name.
- The group "Brightest" is now labelled "Visible by eye" (asked 2026-12-08), because the old name was unclear. Its id (`brightest`), the API and saved choices are unchanged. The text above uses the old label.
