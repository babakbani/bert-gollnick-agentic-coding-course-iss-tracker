# F032: Readable hover card (darker background)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F012, F017, F026, F030

## Goal
The hover card is easy to read wherever it appears, also over the bright Earth, clouds and thousands of dots, because it has a dark background at 70% opacity and lighter text.

## User story
As a visitor hovering satellites over the globe, I want the card to stand out from what is behind it so that I can read it without squinting.

## Current behaviour
**Steps to reproduce:** turn on Satellites (All active) and hover a dot over the Earth, especially near the ice caps or clouds (user screenshot 2026-12-05, STARLINK-36401 over South America).

**Expected:** the card text is clearly readable.

**Actual:** the text is hard to read. The card uses the Quiet Glass panel style (`.glass` in `apps/web/src/style.css`): `--panel` is white at only 6% opacity, with a 16 px blur. The dots and the Earth show through, and the card lines use `--muted` grey (`#a3a6b0`).

## Requirements
- **New token** in the `:root` block of `apps/web/src/style.css`: `--card: rgb(11 12 16 / 0.7)`. This is the app background colour (`--bg`, `#0b0c10`) at 70% opacity, as asked.
- **Card background:** `#objectCard` uses `background: var(--card)`. It keeps the border, the blur and the 14 px corners. Other glass panels (info strip, crew panel, toolbar) are unchanged.
- **Card text:** the fact lines use `--text` (`#f2f2f4`) instead of `--muted`. Measured: over the worst case, pure white behind the card, the 70% background blends to `#545558`, where `--muted` gets only 3.07:1, below the 4.5:1 that WCAG asks for normal text. `--text` gets 6.67:1. Over black, `--text` gets 17.89:1.
- **Pure helper:** `blend(rgba, underHex)` in `apps/web/src/ui/theme.ts` turns a colour with opacity into the solid hex colour it shows over a given background (rounded per channel), so the contrast can be tested.

## Acceptance criteria
- [ ] Hovering a dot over the brightest part of the Earth (ice caps, clouds), the card text is clearly readable.
- [ ] The card is visibly darker than the other glass panels; the globe is still faintly visible through it.
- [ ] The other panels look the same as before.
- [x] Typecheck and the full test suite are green, including the F012 token tests (no colour literals outside `:root`).

## Affected files
- `apps/web/src/style.css`: `--card` token; `#objectCard` background and text colour.
- `apps/web/src/ui/theme.ts`: `blend(rgba, underHex)`.
- `apps/web/src/ui/theme.test.ts`: cases below.

## Out of scope
- Changing the other glass panels.
- Changing the card's layout or content (F026, F030).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/ui/theme.test.ts`
- **Cases:**
  - [x] `blend('rgb(11 12 16 / 0.7)', '#ffffff')` is `'#545558'`; `blend('rgb(11 12 16 / 0.7)', '#000000')` is `'#08080b'` (worked out by hand: 0.7 x 11 + 0.3 x 255 = 84.2, and so on).
  - [x] `blend('rgb(255 255 255 / 0.06)', '#000000')` is `'#0f0f0f'` (today's `--panel` over black).
  - [x] `style.css` defines `--card` as `rgb(11 12 16 / 0.7)`.
  - [x] **Regression:** `--text` on `--card` blended over white has at least 4.5:1 contrast (6.67). Fails today, because the card has no `--card` token.
  - [x] `#objectCard`'s rule sets `background: var(--card)` and `color: var(--text)`.
- **Red first:** the `blend` cases and the regression case.
- **Visual check:** hover dots over the ice caps, clouds, the dark ocean and empty space.

## Implementation ideas (optional)
- `blend` only needs to read `rgb(r g b / a)` (the form the tokens use); anything else can throw, like `luminance` does for non-hex input.

## Open questions and dependencies
- None blocking. Depends on F012 (tokens) and F017 (hover card).

## Implementation notes (2026-12-05)
- `#objectCard` sets `background: var(--card)` itself; its id selector wins over `.glass`, so the other glass panels keep `--panel`.
- The picture (F030) and the bold name were already light; now every card line is `--text`.
- Unticked acceptance criteria are visual: check them in the browser.
