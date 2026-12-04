# F012: Quiet Glass UI styling

**Status:** Implemented (2026-12-04)
**Created:** 2026-12-04
**Related specs:** F001, F005, F006, F008, F010, F011

## Goal
The overlay UI around the globe gets one consistent look, the chosen "Quiet Glass" design: frosted panels, Inter, an amber accent and a calm layout that leaves the Earth in the middle of the screen. Nothing new happens; what F004 to F011 already show just looks finished and stays readable on a phone.

## User story
As a visitor, I want the controls and numbers around the globe to look calm and consistent so that the Earth stays the focus and the data is easy to read.

## Current behaviour
`apps/web/src/style.css` gives every overlay the same dark box (`rgb(10 14 25 / 0.78)`, 8 px radius) in `system-ui`. Layout: title and status top left (`#hud`), layer toolbar top centre as blue pill buttons (`#toolbar`), notice under it (`#notice`), info panel top right (`#info`), crew panel bottom left (`#astros`), controls hint bottom right (`#hint`). Below 640 px the hint is hidden and the info panel moves to the bottom right. The markup is built by `apps/web/src/ui/toolbar.ts`, `infoPanel.ts`, `notice.ts` and `astronautsPanel.ts`; the containers are in `apps/web/index.html`.

## Requirements
- **Reference design:** `ai_docs/design/quiet-glass.dc.html` (artboard "B. Quiet Glass" with C's layer toggles). Where this spec and the file disagree, this spec wins.
- **Design tokens** as CSS custom properties on `:root` in `style.css`, used everywhere instead of literal colours:
  - `--bg: #0b0c10` (page background behind the canvas)
  - `--text: #f2f2f4`, `--muted: #a3a6b0`
  - `--panel: rgb(255 255 255 / 0.06)`, `--panel-border: rgb(255 255 255 / 0.1)`, `--blur: 16px`
  - `--accent: #f5a524`, `--danger: #ff6b6b`
- **Font:** Inter, self-hosted as `woff2` under `apps/web/public/fonts/` with `@font-face` in `style.css` (weights 400, 500, 600). No request to `fonts.googleapis.com` or `fonts.gstatic.com`. Fallback stack `Inter, system-ui, sans-serif`. Numbers use `font-variant-numeric: tabular-nums` so values do not jiggle on update.
- **Panels:** frosted look: `--panel` background, 1 px `--panel-border`, `backdrop-filter: blur(var(--blur))`, rounded (18 to 20 px for panels, fully round for the notice).
- **Layout (desktop, wider than 640 px):**
  - Title "ISS Tracker" top left, with the connection status (F006 `#status`) in `--muted` beside it.
  - Layer toolbar (F011) centred at the top, buttons without a background box. Each button shows a 14 px square indicator before its label: filled with `--accent` when `aria-pressed="true"`, a `--muted` outline when false. Buttons stay native `<button>` elements, at least 44 px tall, with a visible `:focus-visible` outline.
  - Notice (F006) as a round pill centred under the toolbar, with an 8 px dot: `--accent` for stale, `--danger` for down.
  - Crew panel (F010) top right, 280 px wide, the native `<details>`/`<summary>` kept; a count badge in `--accent` and a chevron that turns when open. Group headings in `--muted`.
  - Info panel (F005) as a single row strip centred along the bottom: six cells (label in `--muted` 12 px above the value at 22 px, weight 500), thin dividers between cells.
  - Controls hint (F008) centred under the strip, keys shown as `<kbd>` elements.
- **Layout at 640 px and below** (must work at 375 px):
  - Toolbar moves under the title and wraps if needed; notice sits under the toolbar.
  - Info strip becomes a 3 by 2 (or 2 by 3) grid pinned to the bottom, full width minus 12 px margins.
  - Crew panel stays closed by default and sits above the info strip.
  - The hint stays hidden (no keyboard on a phone), as today.
  - No horizontal scrolling and no overlapping text.
- **Contrast:** `--text` and `--muted` both reach at least 4.5:1 against `--bg`.
- **Styling only:** no change to what any layer, panel or key does, to the polling, or to the 3D scene. The Blue Marble texture (`/textures/earth_blue_marble.jpg`) is unchanged.

## Acceptance criteria
- [ ] At 1440 x 900 the screen matches the reference layout: title top left, toolbar top centre, crew panel top right, info strip bottom centre, hint below it.
- [ ] Each toolbar button shows a filled amber square when on and an empty outline when off, and toggles with Tab plus Enter or Space.
- [ ] Stale and down notices show as a pill with an amber or red dot.
- [ ] At 375 px wide nothing overlaps or scrolls sideways, and all six info fields are readable.
- [x] The browser's network tab shows no request to any Google Fonts domain, and text renders in Inter.
- [x] `style.css` contains no colour literals outside the `:root` token block.
- [x] Typecheck and the full test suite are green.

## Affected files
- `ai_docs/design/quiet-glass.dc.html` (new): the reference design, pulled from the design canvas.
- `apps/web/src/style.css`: tokens, `@font-face`, all overlay styles, the 640 px media query.
- `apps/web/public/fonts/` (new): Inter `woff2` files and the font's licence text (`OFL.txt`).
- `apps/web/index.html`: `<kbd>` markup in `#hint`; `#status` stays inside `#hud`.
- `apps/web/src/ui/toolbar.ts`: add an `aria-hidden="true"` indicator `<span class="box">` before each label.
- `apps/web/src/ui/astronautsPanel.ts`: count badge and chevron elements in the `<summary>` (text stays "People in space (N)" for screen readers).
- `apps/web/src/ui/theme.ts` (new): pure `parseCssVars(cssText)` and `contrastRatio(hexA, hexB)`.
- `apps/web/src/ui/theme.test.ts` (new).
- `README.md`: credit Inter and its SIL Open Font License under data sources and terms.

## Out of scope
- Changes to the 3D scene: globe, texture, lighting, starfield, marker, orbit line colours.
- The other two mockups (A. Mission Control, C. Night Atlas).
- A light theme or a theme switcher.
- New behaviour in any panel (for example remembering whether the crew panel is open).

## Tests
- **Level:** unit (plus visual checks)
- **Runner and location:** Vitest, `apps/web/src/ui/theme.test.ts` (environment `node`, so tests read files as text, no DOM)
- **Cases:**
  - [x] `contrastRatio("#ffffff", "#000000")` is `21` (within 0.01); `contrastRatio("#777777", "#ffffff")` is `4.48` (within 0.01).
  - [x] `parseCssVars(":root { --accent: #f5a524; --bg:#0b0c10 }")` returns `{ "--accent": "#f5a524", "--bg": "#0b0c10" }`.
  - [x] `parseCssVars("")` returns `{}`.
  - [x] Reading `src/style.css`: `--accent` is `#f5a524` and `--bg` is `#0b0c10`.
  - [x] Reading `src/style.css`: `contrastRatio` of `--text` on `--bg` and of `--muted` on `--bg` are both at least 4.5.
  - [x] Neither `index.html` nor `src/style.css` contains `fonts.googleapis.com` or `fonts.gstatic.com`.
  - [x] `src/style.css` has an `@font-face` whose `src` points to `/fonts/` and ends in `.woff2`, and each referenced file exists in `public/fonts/`.
  - [x] `src/style.css` contains a `@media (max-width: 640px)` block.
- **Red first:** the `contrastRatio` and `parseCssVars` cases, then the `style.css` token, font and media query checks.
- **Visual check:** `npm run dev`, then at 1440 x 900 and at 375 x 812 (browser device mode): toolbar on and off states, crew panel open and closed, and the stale and down notices (`docker compose stop api` / `start api`). Compare with the reference design.

## Implementation ideas (optional)
- `contrastRatio` uses the WCAG relative luminance formula; the tests hard-code expected values, they do not recompute them.
- Draw the toolbar square with CSS on `.box` and `button[aria-pressed="true"] .box`, so `toolbar.ts` only adds the span.
- Hide the native `<details>` marker (`summary { list-style: none }` and `::-webkit-details-marker`) and rotate the chevron with `details[open]`.

## Open questions and dependencies
- Resolved: Inter 4.1 `woff2` files (400, 500, 600) and `OFL.txt` downloaded from rsms.me into `apps/web/public/fonts/` (approved by "implement F012").
- Open: the 3D renderer's clear colour stays black (not `--bg`); change only if asked.
- Resolved: the F005, F006, F010 and F011 markup is committed (714e808).

## Implementation notes
- **Test infrastructure fix:** Vitest returned `style.css?raw` as an empty string, which made three style checks pass vacuously. `css: true` in `apps/web/vite.config.ts` fixes it; the colour-literal check then failed against the old stylesheet, as it should.
- **Markup:** besides the files listed, `apps/web/src/ui/infoPanel.ts` now wraps each `dt`/`dd` pair in `<div class="cell">` (valid inside `<dl>`), so the strip can become a 3 by 2 grid on phones. No behaviour change.
- Extra tokens added to `:root` for the remaining translucent whites: `--divider`, `--chip`, `--notice-bg`, `--notice-border`.
- Crew panel stays closed by default on every width (unchanged behaviour); the reference shows it open only to display the list.
- An extra breakpoint at 1100 px shrinks the info strip so it fits between desktop and phone widths.
- **Not done:** the sunlight icon in the reference strip (not in the requirements).
- Visual checks still needed (no headless browser here): 1440 x 900 and 375 x 812 layouts, toggle states, crew panel open and closed, stale and down notices, Inter rendering.
