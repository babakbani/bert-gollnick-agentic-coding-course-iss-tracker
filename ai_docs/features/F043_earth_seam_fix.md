# F043: Remove the gray line at 180 degrees (bugfix)

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F001, F027, F040

## Goal
The Pacific looks like open ocean, without the thin gray line that runs from north to south at 180 degrees longitude and looks like a border.

## User story
As a visitor looking at the Pacific, I want to see only what is really there so that I do not mistake a flaw in the picture for the International Date Line.

## Current behaviour
**Steps to reproduce:** turn Time zones and Day/night off and turn the globe to the Pacific, between New Zealand and Hawaii (user screenshot 2026-12-08).

**Expected:** plain ocean.

**Actual:** a straight, thin gray line from the Arctic to the Antarctic.

**Cause:** `apps/web/public/textures/earth_blue_marble.jpg` (3840 x 1920) is wrapped around the globe, so its left and right edges meet at 180 degrees. The right edge is damaged:
- The last column of pixels has an average brightness of 80.7 (0 to 255). The columns next to it, and the left edge, are about 35. The second-last column is too dark (24.0).
- JPEG saves pictures in blocks of 8 pixels, so weaker traces are spread over the last 8 columns.

The code that places the picture on the globe is correct.

## Requirements
- **Repair the file, not the code:** the last 8 columns are replaced, row by row, by an even blend from the last good column (3831) to the first column of the left edge (0). That is 0.75 degrees of longitude, about 83 km at the equator.
- **Nothing else changes:** same file name, 3840 x 1920 pixels, no shift of the map, and the same JPEG quality settings. Saving a JPEG again changes other pixels slightly. Tried in memory: 0.33 of 255 on average, which cannot be seen.
- **Repeatable:** a small script, `scripts/fix-earth-seam.py`, does the repair. With `--check` it changes nothing and only reports whether the edge is good, so running the repair twice can be avoided.
- **No new dependency for the app:** the script uses the Python library Pillow, which is only needed to run the script by hand. It is not part of the app, the tests or the Docker images.

## Acceptance criteria
- [x] The line is gone, with Day/night on and off, close up and from far away.
- [ ] Coasts and islands near 180 degrees (eastern Russia, Fiji) continue across the edge without a visible step.
- [ ] The rest of the Earth looks the same, and the time zone borders (F027) still match the coasts.
- [x] The file is not larger than 1.2 MB (today 1.11 MB).
- [x] Typecheck and the full test suite are green.

## Affected files
- `scripts/fix-earth-seam.py` (new): the repair and the `--check` option.
- `apps/web/public/textures/earth_blue_marble.jpg`: the repaired picture.
- `apps/web/src/scene/earthTexture.test.ts` (new): the file cases below.
- `README.md`: the texture credit says that the right edge was repaired.

## Out of scope
- A sharper or different Earth picture, clouds, or night lights.
- Drawing the real International Date Line.
- The whitish wireframe seen with the Earth skin off (F040).

## Tests
- **Level:** unit for the file, and a pixel check by the script (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/scene/earthTexture.test.ts`; `python3 scripts/fix-earth-seam.py --check`. The web tests run without a browser and cannot read JPEG pixels, so the pixel check is in the script.
- **Cases:**
  - [x] **Regression (pixels):** `--check` fails when the average brightness of any of the last 8 columns differs by more than 5 from that of column 0 (34.6). Today it fails with 80.7 for column 3839 and 24.0 for column 3838. After the repair it passes (tried: 34.7 to 35.4).
  - [x] **Regression (file):** the SHA-256 of the picture is not `16002ce631925ee643bc50b405abca63e8b4eab8d9e0505b57f0f1dc3ac0f8c7`, the damaged file, so it cannot come back unnoticed.
  - [x] The file starts with the JPEG signature (`FF D8 FF`), its header says 3840 x 1920, and it is under 1.2 MB.
  - [x] The existing case in `createScene.test.ts` that pins the map to the coordinates (lon 90E on -Z) still passes unchanged.
- **Red first:** the two regression cases.
- **Visual check:** screenshots of the Pacific before and after, close up and from far away.

## Implementation ideas (optional)
- Pillow can reuse the original's quality tables (`qtables=im.quantization`) and colour sampling, which keeps the rest of the picture almost identical.
- The web tests can read the file's bytes with Vite's `?inline`, as `apps/web/src/ui/cardIcons.test.ts` does, and calculate the hash with `crypto.subtle`.

## Open questions and dependencies
- None blocking. The browser may keep showing the old picture from its cache; a hard reload (Ctrl+Shift+R, or Cmd+Shift+R on a Mac) loads the new one.
- Depends on F001 (globe and picture).

## Implementation notes (2026-12-08)
- `--check` before: columns 3838 (24.0) and 3839 (80.7) are damaged. After: none.
- Compared in headless Chrome: the line at 180 degrees is visible before and gone after, from far away and close up, with Day/night off.
- Still to check by eye: the coast of eastern Russia and Fiji close up, and the time zone borders.
