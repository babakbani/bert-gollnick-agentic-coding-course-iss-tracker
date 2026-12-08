# F044: ISS icon that looks like the real station

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F004, F013, F025, F030

## Goal
The cartoon ISS on the globe looks like the real space station: a long truss with rows of narrow solar panels, dark above and orange below, white radiators and a cluster of modules in the middle.

## User story
As a visitor, I want the cartoon ISS to look like the photos I know so that I recognise it straight away.

## Current behaviour
- The marker (F004) is a sprite with `apps/web/public/icons/iss.svg`, loaded in `apps/web/src/scene/issMarker.ts` at size 0.12 (Earth radius = 1).
- The icon has only four wide yellow panels, a thin line as the truss and a plain block in the middle. The real station has many narrow panels in two rows (user photo 2026-12-08).
- The file is 128 x 128 px, so it gets blurry close up in the lock view (`L`, F025).

## Requirements
- **New drawing** in `apps/web/public/icons/iss.svg`, our own work, not traced from the photo. The drawing is in "Design" below:
  - eight narrow panels above the truss in grey-brown and eight below in orange, in groups of four on each side;
  - a light grey truss across the full width;
  - two white radiators and a stack of light grey modules in the middle.
- **Sharper:** 256 x 256 px, with the same 128 x 128 drawing area.
- **A little larger:** the marker's default size goes from 0.12 to 0.15, because the finer panels are hard to see at the old size.
- **Same centre:** the truss and the main module stay in the middle of the picture, so the ISS position, the trail's end (F029, F041) and the spacewalker's tether (F013) still fit.
- No change to how the marker moves or when it shows.

## Design
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 128 128">
  <!-- Self-made ISS icon: truss, eight dark and eight orange solar wings, white radiators, modules. -->
  <g>
  <rect x="4" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M8 16v40M4 26h8M4 36h8M4 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="14" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M18 16v40M14 26h8M14 36h8M14 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="26" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M30 16v40M26 26h8M26 36h8M26 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="36" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M40 16v40M36 26h8M36 36h8M36 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="84" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M88 16v40M84 26h8M84 36h8M84 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="94" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M98 16v40M94 26h8M94 36h8M94 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="106" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M110 16v40M106 26h8M106 36h8M106 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="116" y="16" width="8" height="40" fill="#a79c8c"/>
  <path d="M120 16v40M116 26h8M116 36h8M116 46h8" stroke="#5f574c" stroke-width="0.8" fill="none"/>
  <rect x="4" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M8 72v40M4 82h8M4 92h8M4 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="14" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M18 72v40M14 82h8M14 92h8M14 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="26" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M30 72v40M26 82h8M26 92h8M26 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="36" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M40 72v40M36 82h8M36 92h8M36 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="84" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M88 72v40M84 82h8M84 92h8M84 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="94" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M98 72v40M94 82h8M94 92h8M94 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="106" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M110 72v40M106 82h8M106 92h8M106 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  <rect x="116" y="72" width="8" height="40" fill="#f2942e"/>
  <path d="M120 72v40M116 82h8M116 92h8M116 102h8" stroke="#a85a10" stroke-width="0.8" fill="none"/>
  </g>
  <g fill="#d5d8df">
  <rect x="7" y="56" width="2" height="16"/>
  <rect x="17" y="56" width="2" height="16"/>
  <rect x="29" y="56" width="2" height="16"/>
  <rect x="39" y="56" width="2" height="16"/>
  <rect x="87" y="56" width="2" height="16"/>
  <rect x="97" y="56" width="2" height="16"/>
  <rect x="109" y="56" width="2" height="16"/>
  <rect x="119" y="56" width="2" height="16"/>
  </g>
  <rect x="4" y="61" width="120" height="6" rx="1.5" fill="#e5e7eb" stroke="#8b909c" stroke-width="1"/>
  <path d="M10 61l6 6l6-6l6 6l6-6l6 6M88 61l6 6l6-6l6 6l6-6l6 6" stroke="#8b909c" stroke-width="1" fill="none"/>
  <g fill="#ffffff" stroke="#8b909c" stroke-width="1"><rect x="47" y="46" width="9" height="13"/><rect x="72" y="46" width="9" height="13"/><path d="M47 50.3h9M47 54.6h9M72 50.3h9M72 54.6h9"/></g>
  <g fill="#e5e7eb" stroke="#8b909c" stroke-width="1">
  <rect x="59" y="32" width="10" height="20" rx="3"/><rect x="58" y="50" width="12" height="26" rx="3"/>
  <rect x="47" y="76" width="34" height="10" rx="4"/><rect x="59" y="84" width="10" height="13" rx="3"/></g>
  <path d="M55 36h18" stroke="#e5e7eb" stroke-width="2.5"/><path d="M60 39h8M59 57h10M59 69h10M56 77v8M72 77v8" stroke="#8b909c" stroke-width="1"/>
</svg>
```

## Acceptance criteria
- [x] The ISS on the globe shows two rows of narrow panels, dark above and orange below.
- [ ] It is recognisable in the start view, over the dark sky, the ocean and land, and on a phone (440 x 956).
- [x] It is sharp in the lock view (`L`).
- [x] The trail still ends at the ISS, and the spacewalker's tether still starts there.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/public/icons/iss.svg`: the new drawing.
- `apps/web/src/scene/issMarker.ts`: the default size, as an exported constant `ISS_MARKER_SIZE`.
- `apps/web/src/scene/issMarker.test.ts` (new): cases below.

## Out of scope
- A 3D model of the ISS, or turning the icon with the direction of travel.
- The browser tab icon (`favicon.svg`), which is simplified on purpose for 16 px.
- The satellite pictures on the hover card (F030, F039).
- New README screenshots.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/scene/issMarker.test.ts` (the SVG is read with `?raw`)
- **Cases:**
  - [x] The SVG has `width="256"`, `height="256"` and `viewBox="0 0 128 128"`.
  - [x] It has exactly 8 rectangles with fill `#a79c8c` and 8 with fill `#f2942e`.
  - [x] **Centred:** the left edges (`x`) of each row of panels are 4, 14, 26, 36, 84, 94, 106 and 116. With a width of 8 that is the same distance from both sides of the 128 wide picture.
  - [x] It contains no `<image>`, `<script>` or `href`, so it is a pure drawing that loads nothing else.
  - [x] `ISS_MARKER_SIZE` is `0.15`.
- **Red first:** the size, panel and marker size cases.
- **Visual check:** start view, follow view (`F`), lock view (`L`) and phone size.

## Open questions and dependencies
- None blocking, if the look in the comparison picture is fine.
- Depends on F004 (marker).

## Implementation notes (2026-12-08)
- Checked in headless Chrome: the new icon in the start view and the lock view, where it is sharp and the tether still starts at its centre.
- Still to check by eye: over land and ocean, and on a phone.
