# F034: Toolbar no longer overlaps the title and time (bugfix)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F011, F012, F019, F024, F028

## Goal
The title, its status text ("live", "Simulated 20:45:38 UTC") and the layer toolbar never overlap. When the window is too narrow for them to share one row, the toolbar moves to its own row under the title.

## User story
As a visitor on a laptop-sized window, I want to read the title, the simulated time and every layer button so that I can tell what time I am looking at and switch layers.

## Current behaviour
**Steps to reproduce:** open the app in a desktop window about 1,400 px wide (for example a 1440 px laptop screen with a browser sidebar). Click 60x so the status reads "Simulated …".

**Expected:** the title, the time and the toolbar are all readable.

**Actual:** the toolbar's first buttons ("ISS", "Spacewalker") sit on top of the "Simulated 20:45:38 UTC" text (user screenshots 2026-12-05, 1,424 px wide).

**Cause:**
- The title `#hud` in `apps/web/index.html` is fixed at the top left (`top: 32px; left: 40px` in `apps/web/src/style.css`), and holds `#status`, which `main.ts` fills with the connection state or the simulated time (F028).
- The toolbar `#toolbar` is fixed and centred on the page (`left: 50%; transform: translateX(-50%)`). Since F024 to F027 it has 10 layer buttons plus the satellite group picker, about 1,175 px wide, so its left edge is at about 125 px in a 1,424 px window, while the title and time reach to about 290 px.
- Only the phone layout (640 px wide or less, F019) moves the toolbar, so widths between about 640 and 1,800 px overlap.

## Requirements
- **Decision (pure):** `toolbarNeedsOwnRow(viewportWidth, toolbarWidth, titleRight, gap = 16)` in a new `apps/web/src/ui/headerLayout.ts` returns `true` when the centred toolbar would start less than `gap` px to the right of the title's right edge, that is when `(viewportWidth - toolbarWidth) / 2 < titleRight + gap`.
- **Applying it:** `main.ts` measures the width of the window, the toolbar's own width and the title's right edge (including the status text), and sets the class `toolbar-below` on `<body>` when the toolbar needs its own row. It checks again when the window is resized, when the toolbar's or the title's size changes (for example "live" becoming "Simulated 20:45:38 UTC", or the satellite picker appearing), using a `ResizeObserver`.
- **Own row:** with `body.toolbar-below`, the toolbar stays centred but moves down to `top: 64px`, under the title. The connection notice (`#notice`, today at `top: 84px`) moves down to `top: 124px` so it does not cover the toolbar.
- **Phones unchanged:** the phone layout (F019) keeps its own scrolling toolbar row; `toolbar-below` has no effect there.
- **Wide windows unchanged:** when everything fits, the toolbar stays on the title's row as today.

## Acceptance criteria
- [ ] At 1,424 px wide, sped up to 60x, the "Simulated …" time and the toolbar do not overlap; the toolbar sits on its own row under the title.
- [ ] On a wide window (for example 2,560 px) the toolbar stays on the title's row.
- [ ] Resizing the window across the point where they meet moves the toolbar between the two rows without a reload.
- [ ] The connection notice (stale or offline) does not cover the toolbar in either layout.
- [ ] The phone layout at 440 x 956 looks as before.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/ui/headerLayout.ts` (new, pure): `toolbarNeedsOwnRow`.
- `apps/web/src/ui/headerLayout.test.ts` (new): cases below.
- `apps/web/src/main.ts`: measure, observe and toggle `body.toolbar-below`.
- `apps/web/src/style.css`: the `body.toolbar-below` rules for `#toolbar` and `#notice`.
- `apps/web/src/ui/theme.test.ts`: the CSS rule check below.

## Out of scope
- Shrinking or regrouping the toolbar buttons (for example a "More" menu).
- Changes to the phone layout (F019) or the info strip.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/ui/headerLayout.test.ts`, `apps/web/src/ui/theme.test.ts`
- **Cases** (widths in CSS px, worked out by hand):
  - [x] **Regression:** `toolbarNeedsOwnRow(1424, 1175, 290)` is `true` (toolbar would start at 124.5 px, left of the title's 290 px edge). Fails today because there is no such check.
  - [x] `toolbarNeedsOwnRow(2560, 1175, 290)` is `false` (starts at 692.5 px).
  - [x] Edge: `toolbarNeedsOwnRow(1772, 1176, 282)` is `false` (starts at exactly 298 = 282 + 16); `toolbarNeedsOwnRow(1770, 1176, 282)` is `true` (297).
  - [x] `toolbarNeedsOwnRow(1424, 1175, 290, 0)` is `true` and `toolbarNeedsOwnRow(1000, 400, 290, 0)` is `false` (gap 0; starts at 300).
  - [x] `style.css` has a `body.toolbar-below #toolbar` rule with `top: 64px` and a `body.toolbar-below #notice` rule with `top: 124px`.
- **Red first:** the regression case and the CSS rule check.
- **Visual check:** the acceptance criteria above, at 1,424 px and 2,560 px wide, at 1x and 60x, and on a phone size.

## Implementation ideas (optional)
- Measure the toolbar's width with `offsetWidth` (not affected by its `translateX(-50%)`), and the title's right edge with `getBoundingClientRect().right`.
- Put the `toolbar-below` rules before the phone media query so the phone rules still win there, or limit them with `@media (min-width: 641px) and (min-height: 501px)`.

## Open questions and dependencies
- None blocking. Depends on F011 and F024 (toolbar), F019 (phone layout) and F028 (simulated time in the status).

## Implementation notes (2026-12-05)
- The `toolbar-below` rules sit inside `@media (min-width: 641px) and (min-height: 501px)`: `body.toolbar-below #toolbar` is more specific than the phone rule, so without the media query it would have overridden the F019 phone layout.
- A `ResizeObserver` on `#toolbar` and `#hud` plus the window `resize` event re-check the layout; the fixed title shrinks to its text, so a longer status ("Simulated ...") triggers a re-check.
- Unticked acceptance criteria are visual: check them in the browser.
