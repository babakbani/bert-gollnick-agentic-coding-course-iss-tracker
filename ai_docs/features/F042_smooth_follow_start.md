# F042: Glide into the follow view instead of jumping (bugfix)

**Status:** Implemented (2026-12-08)
**Created:** 2026-12-08
**Related specs:** F008, F022, F025, F028, F033

## Goal
Pressing `F` glides the camera from wherever it is to the follow view and then keeps following the ISS, as smoothly as `R` already glides back to the start view.

## User story
As a visitor switching between the start view and the ISS, I want the camera to glide to the ISS when I press `F` so that I keep my bearings and the switch looks good in a demo.

## Current behaviour
**Steps to reproduce:** press `F`, then `R` and wait for the glide to finish, then press `F` again (user report 2026-12-08).

**Expected:** the camera glides to the ISS and follows it.

**Actual:** the view jumps to the ISS in a single frame. This happens on every `F`, also the first one. It stands out after `R`, because that one does glide.

**Cause:** `toggleFollow` in `apps/web/src/main.ts` only sets `following = true`. The next frame puts the camera straight into the follow position (`camera.position.copy(followDir)...`). F022 left the start of follow mode out of scope.

## Requirements
- **Glide from any view:** `F` moves the camera from its current position to the follow direction (F033), starting slowly, fastest around the middle, and slowing down on arrival, like `R` (F022).
- **Moving goal:** the ISS keeps moving during the glide, so the follow direction is worked out again for every frame. The camera arrives exactly on it and goes on following, without a jump at the end. This also holds at 60x and 600x.
- **How each frame moves (pure, in `apps/web/src/cameraTween.ts`):**
  - Progress is `p = easeInOut(elapsed / duration)`, as for `R`.
  - `glideFraction(pBefore, pNow)` is the part of the way still left that this frame covers: `(pNow - pBefore) / (1 - pBefore)`, and 1 when `pNow` or `pBefore` is 1.
  - `turnTowards(from, to, fraction)` turns a direction that part of the way: latitude evenly, longitude the short way around.
- **North stays up:** the glide turns around the Earth's axis and never takes a short cut over a pole, where the view would spin around.
- **Duration:** `resetDuration` (F022) for the angle between the current and the follow direction, with no change in distance: about 0.8 to 2 seconds. When already there, follow starts at once.
- **Zoom:** the distance stays as it is, as today. `+` and `-` keep working during the glide. If the view was shifted sideways, its centre glides back to the Earth's centre.
- **Interruptions:**
  - `F` again stops the glide and follow mode, and the camera stays where it is.
  - `R` glides back to the start view from where the camera is.
  - `F` during the `R` glide starts the follow glide from there.
  - `L` switches to the lock view at once, as today.
  - A drag or scroll stops the glide and follow mode, as today.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, `F` jumps as today.
- **No ISS position yet:** the camera stays still, and the glide starts with the first position.

## Acceptance criteria
- [x] `F`, `R`, `F` glides every time, without a jump at the start or the end.
- [ ] From the far side of the globe, `F` turns the globe around its axis, with north up all the way.
- [ ] At 60x and 600x the glide ends on the moving ISS without a jump.
- [x] Pressing `F` halfway through the `R` glide, or `R` halfway through the `F` glide, continues from where the camera is.
- [ ] Dragging during the glide hands over control at once, without leftover movement.
- [x] From the lock view (`L`), `F` glides from the lock camera's position.
- [x] With reduced motion on, `F` jumps as today.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/cameraTween.ts`: `glideFraction` and `turnTowards`.
- `apps/web/src/cameraTween.test.ts`: cases below.
- `apps/web/src/main.ts`: `toggleFollow` starts the glide; the `if (following)` block takes one step per frame until it arrives; interruptions and the reduced-motion check.

## Out of scope
- Gliding into or out of the lock view (`L`, F025). Leaving it still turns the camera to face the Earth's centre at once; only the camera's position glides.
- Changing the `R` glide (F022), including its path.
- Changing the follow view itself (tilt, zoom), or keeping follow mode on while scrolling.
- Smoothing the follow view at 3600x, where the ISS circles the Earth in about 1.5 seconds. The glide still has no jump there, but it is fast.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/cameraTween.test.ts`
- **Cases** (lat 0, lon 0 is +X; lon 90E is -Z; within 0.0001):
  - [x] `glideFraction(0, 0.5)` is `0.5`; `glideFraction(0.5, 0.75)` is `0.5`; `glideFraction(0.9, 1)` and `glideFraction(1, 1)` are `1`; `glideFraction(0.3, 0.3)` is `0`.
  - [x] `turnTowards([1, 0, 0], [0, 0, -1], 0.5)` is `[0.7071, 0, -0.7071]`; with fraction 0 it is the start, with 1 the end.
  - [x] **Not over the pole:** from 45N 0E `[0.7071, 0.7071, 0]` to 45N 180E `[-0.7071, 0.7071, 0]`, halfway has `y = 0.7071` (still 45N), not 1.
  - [x] **The short way around:** from 170E `[-0.9848, 0, -0.1736]` to 170W `[-0.9848, 0, 0.1736]`, halfway is `[-1, 0, 0]`.
  - [x] **Straight up:** from `[0, 1, 0]` to `[1, 0, 0]`, every result is a number (no `NaN`) with length 1.
  - [x] **Regression, no jump with a moving goal:** 120 frames over 2 s, from lat 14, lon 0 to a goal that starts at lat 20, lon 170E and moves east 39 degrees per second (600x). The first frame turns less than 0.1 degrees, no frame turns more than 3.5 degrees, and the last frame is exactly at the goal. Today the first frame turns the whole way.
- **Red first:** all of the above.
- **Visual check:** the acceptance criteria above, at 1x, 60x and 600x.

## Implementation ideas (optional)
- Keep the glide's state (`duration`, start time, last `p`) separate from the `R` tween, because its goal moves. `stopTween` can end both.
- Turn the controls' damping off during the glide, as F022 does, so leftover drag momentum does not pull the camera away.
- Simulated with these numbers before writing: the first frame turns 0.035 degrees and the fastest 2.9 degrees.

## Open questions and dependencies
- None blocking. Depends on F022 (easing, duration), F028 (app clock) and F033 (follow direction).
- The debris drop animation and the whitish wireframe fix, both mentioned as F042 earlier, get the next free numbers when they are written.

## Implementation notes (2026-12-08)
- Measured in headless Chrome with the time zone labels: the largest movement of a label between two frames after pressing `F`. From the start view 464 px before and 11 px after; after `R` also 464 and 11; halfway through the `R` glide 286 and 12; at 600x 472 and 13. The `R` glide itself is 12. With reduced motion it still jumps, as required.
- Still to check by eye: dragging during the glide, the turn from the far side, and 60x. Those criteria are not ticked.
- `F` from the lock view (`L`) keeps the lock view's distance, as it did before this change. That is so close to the Earth that the ISS can be outside the picture; pressing `-` helps. A follow-up could zoom out to the normal distance during the glide.
