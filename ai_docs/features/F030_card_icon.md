# F030: Picture on the hover card (cartoon satellite, rocket stage or tumbling rock)

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F012, F013, F015, F016, F017, F026

## Goal
When the user hovers a dot, the hover card shows a small pixel-art picture at the top: a cartoon satellite for satellites, a cartoon spent rocket stage for rocket bodies, or a slowly rotating rock for debris. It makes it obvious at a glance what kind of object they are looking at.

## User story
As a visitor exploring the dots around the Earth, I want a small picture on the hover card so that I can see straight away whether it is a working satellite or a piece of junk.

## Current behaviour
- `apps/web/src/ui/objectCard.ts` (F017) builds the card from `cardLines(obj)` in `apps/web/src/identify.ts` (F026): the name in `<strong>`, then one `<span>` per fact. It then places the card next to the pointer with `placeCard` (`apps/web/src/scene/picking.ts`), using the card's measured size.
- The card is styled as `#objectCard` in `apps/web/src/style.css`: at most 300 px wide, glass panel, column layout.
- There are no pictures on the card. Our own icons live in `apps/web/public/icons/` (`iss.svg`, `astronaut.svg`).

## Requirements
- **Choosing the picture (pure):** `cardIcon(type)` in `apps/web/src/identify.ts` returns:
  - `'satellite'` for type `PAY` (payload);
  - `'rocket'` for `R/B` (spent rocket stage, decided 2026-12-05);
  - `'rock'` for `DEB` (debris) and `UNK`;
  - `null` when the type is missing (the card then has no picture, as today).
- **The pictures:** three self-made pixel-art bitmaps, 32 x 32 px PNG, transparent background, in `apps/web/public/icons/`:
  - `card-satellite.png`: a cartoon satellite (box body, two solar panels, a small dish).
  - `card-rocket.png`: a cartoon spent rocket stage (a white cylinder with a band, a nozzle at one end, no flame).
  - `card-rock.png`: a lumpy grey-brown rock with a few craters.
  
  Both are drawn from a hand-written pixel map by `scripts/make-card-icons.py` (Python standard library only, writes PNG with `zlib`), so the art is our own: no licence questions and no new dependency. The PNGs and the script are committed.
- **On the card:** the picture sits at the top, above the name, shown at 64 x 64 CSS px with `image-rendering: pixelated` so the pixels stay sharp. `width` and `height` are set on the `<img>`, so the card's size is right before the image has loaded and `placeCard` still keeps the card on screen. `alt` is `"Satellite"`, `"Rocket stage"` or `"Debris"`. The on-screen size is 64 px (decided 2026-12-05).
- **Motion:**
  - The rock turns slowly and steadily, one turn every 6 s (CSS animation).
  - The satellite floats gently up and down by 2 px every 3 s.
  - The rocket stage tumbles end over end, one turn every 10 s.
  - All three are still when the system asks for reduced motion (`prefers-reduced-motion: reduce`).
- **Instant display:** the three images are loaded once when the page starts, so the first hover shows the picture straight away.
- The card stays at most 300 px wide. The picture adds one row at the top; it does not count towards F026's 7-line limit.

## Acceptance criteria
- [ ] Hovering a Starlink or GPS dot shows the cartoon satellite above the name.
- [ ] Hovering a debris dot shows the rock, turning slowly.
- [ ] Hovering a rocket body (e.g. an `R/B` in the Brightest group) shows the rocket stage, tumbling slowly.
- [ ] With reduced motion turned on in the system settings, all three pictures are still.
- [ ] The pictures look sharp and pixelated, not blurry, at 64 px.
- [ ] Near the edges of the window the card, picture included, stays fully on screen.
- [ ] The network tab shows the three PNGs loaded once at start, not on every hover.
- [x] Typecheck and the full test suite are green.

## Affected files
- `scripts/make-card-icons.py` (new): pixel maps and a small PNG writer.
- `apps/web/public/icons/card-satellite.png`, `apps/web/public/icons/card-rocket.png`, `apps/web/public/icons/card-rock.png` (new, generated).
- `apps/web/src/identify.ts`: `cardIcon(type)` and `CARD_ICONS` (`{ satellite, rocket, rock }`, each `{ src, alt }`).
- `apps/web/src/identify.test.ts`: cases below.
- `apps/web/src/ui/cardIcons.test.ts` (new): checks the PNG files and the CSS rules.
- `apps/web/src/ui/objectCard.ts`: adds the `<img>` above the name when `cardIcon` gives a picture.
- `apps/web/src/main.ts`: preloads the three images.
- `apps/web/src/style.css`: picture size, `image-rendering`, the three animations and the reduced-motion rule.

## Out of scope
- A different picture per constellation (Starlink, GPS, ...) or real photos.
- Pictures for the ISS marker or the info panel.
- 3D models, or turning the rock with three.js (the rock turns with CSS).
- Changing the card's text (F026).

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/identify.test.ts`, `apps/web/src/ui/cardIcons.test.ts`
- **Cases:**
  - [x] `cardIcon('PAY')` is `'satellite'`.
  - [x] `cardIcon('R/B')` is `'rocket'`.
  - [x] `cardIcon('DEB')` is `'rock'`; `cardIcon('UNK')` is `'rock'`.
  - [x] `cardIcon(undefined)` and `cardIcon(null)` are `null`.
  - [x] `CARD_ICONS.satellite` is `{ src: '/icons/card-satellite.png', alt: 'Satellite' }`; `CARD_ICONS.rocket` is `{ src: '/icons/card-rocket.png', alt: 'Rocket stage' }`; `CARD_ICONS.rock` is `{ src: '/icons/card-rock.png', alt: 'Debris' }`.
  - [x] Each PNG file exists, starts with the PNG signature (`89 50 4E 47 0D 0A 1A 0A`) and its header says 32 x 32 (bytes 16 to 23 read as width 32, height 32).
  - [x] Each PNG is under 4 KB.
  - [x] `style.css` contains `image-rendering: pixelated` for the card picture, and a `prefers-reduced-motion: reduce` rule that sets `animation: none` on it.
- **Red first:** the `cardIcon` and `CARD_ICONS` cases, then the PNG file checks.
- **Visual check:** hover a satellite, a rocket stage and a debris piece; near each window edge; with reduced motion on.

## Implementation ideas (optional)
- A PNG writer needs only a signature, an `IHDR` chunk (32, 32, bit depth 8, colour type 6 RGBA), one `IDAT` chunk (`zlib.compress` of the rows, each starting with filter byte 0) and `IEND`, each chunk with its CRC from `zlib.crc32`.
- Pixel maps as a list of 32 strings with one character per pixel and a small palette (`.` transparent, `#` outline, ...) are easy to read and change.
- Reuse the accent and muted colours from the Quiet Glass tokens (F012) in the palettes, so the pictures match the app.
- The F012 token test forbids colour literals in `style.css`, so the CSS should use `var(...)` only; the colours live in the PNGs.

## Open questions and dependencies
- Decided (2026-12-05): rocket stages get their own cartoon picture; the picture is 64 px on screen.
- Depends on F017 (hover card) and F026 (card layout).

## Implementation notes (2026-12-05)
- `scripts/make-card-icons.py` draws with small shape helpers (rectangles, discs, an automatic dark outline) instead of hand-typed pixel maps; the result is the same kind of 32 x 32 pixel art. Sizes: satellite 227 B, rocket stage 173 B, rock 287 B.
- The PNG test reads the files through Vite's `?inline` import (base64), because the web app has no Node type definitions and adding them would be a new dependency.
- The picture gets a class with its kind (`card-icon rock`), which picks the animation.
- Served by nginx: `/icons/card-*.png` return 200 `image/png`.
- Unticked acceptance criteria are visual: check them in the browser.
