# F029: Tapered, fading ISS trail

**Status:** Implemented (2026-12-05)
**Created:** 2026-12-05
**Related specs:** F004, F007, F011

## Goal
The ISS's past path looks like a comet tail: widest and brightest right behind the station, narrowing and fading to nothing 90 minutes back, so the direction of travel and the age of each part of the trail are clear at a glance.

## User story
As a visitor, I want the trail to taper and fade behind the ISS so that I can see at once where it is going and how recent each part of the path is.

## Current behaviour
- `apps/web/src/orbit/trail.ts`: `createTrail` keeps up to `TRAIL_CAP` = 1,080 points (90 minutes, one fix every 5 s).
- `apps/web/src/main.ts`: each fix pushes the marker position and calls `paths.setTrail(trail.points())`.
- `apps/web/src/scene/paths.ts`: the trail is a `Line` with `LineBasicMaterial` (amber `0xf59e0b`, opacity 0.9). It is 1 pixel wide and the same everywhere; WebGL cannot draw lines of varying width. The trail ends at the last fix, so it can lag a few seconds behind the gliding marker.
- The predicted next orbit (dashed, blue) shares the Orbit toggle.

## Requirements
- **Ribbon instead of a line:** the trail becomes a thin flat strip that always faces the camera, so it has a width that can change along its length.
- **Taper (pure):** for trail point `i` of `n` (0 = oldest), with `s = i / (n - 1)` (1 at the ISS): width `0.012 * s` scene units, opacity `0.9 * s^1.5`. One point only: full width and opacity.
- **Attached to the ISS:** the newest end of the strip is the marker's current (eased) position every frame, so there is no gap between the station and its trail.
- **Camera-facing strip (pure):** each point gets two vertices, `p + side * w / 2` and `p - side * w / 2`, where `side` is the unit vector perpendicular to both the trail direction at `p` and the direction from `p` to the camera. Where that is undefined (two identical points, or looking straight along the trail), reuse the previous point's `side`.
- **Predicted orbit fades in (decided 2026-12-05):** the dashed blue path starts invisible at the ISS and reaches its full opacity (0.8) a quarter of the way along: point `j` of `m` gets opacity `0.8 * min(1, j / (0.25 * (m - 1)))`, so trail and prediction read as one path through the station.
- **Look:** same amber colour as today, opacity per vertex, no depth writes so it blends over the globe and the dots cleanly. The predicted orbit stays a dashed line.
- **Same rules as today:** capped at `TRAIL_CAP`, hidden with the Orbit toggle (F011), cleared on the same events.

## Acceptance criteria
- [ ] The trail is widest and most opaque at the ISS and narrows and fades to nothing at its oldest end.
- [ ] There is no gap between the ISS marker and the start of the trail while it glides between fixes.
- [ ] The trail looks the same width from any angle (it faces the camera), with no twisting or flickering when rotating the globe.
- [ ] The dashed predicted orbit starts invisible at the ISS and is fully visible a quarter of the way along.
- [ ] The Orbit toggle still hides the trail and the predicted orbit together.
- [x] Typecheck and the full test suite are green.

## Affected files
- `apps/web/src/orbit/taper.ts` (new, pure): `taper(i, n)`, `fadeIn(j, m)` and `ribbonVertices(points, camera, widths)`.
- `apps/web/src/orbit/taper.test.ts` (new).
- `apps/web/src/scene/paths.ts`: the trail becomes a ribbon mesh (position and RGBA colour attributes, `MeshBasicMaterial` with `vertexColors`, `transparent`, `depthWrite: false`, double-sided); `setTrail(points)` stays, plus `update(camera, head)` each frame.
- `apps/web/src/main.ts`: call the per-frame update with the camera and the marker position.

## Out of scope
- Changing the trail's length (90 minutes) or colour.
- Tapering the width of the predicted orbit (it stays a dashed line; only its opacity fades in).
- Trails for satellites or debris.

## Tests
- **Level:** unit (plus a visual check)
- **Runner and location:** Vitest, `apps/web/src/orbit/taper.test.ts`
- **Cases:**
  - [x] `taper(4, 5)` is width `0.012`, opacity `0.9` (the ISS end).
  - [x] `taper(0, 5)` is width `0`, opacity `0` (the oldest end).
  - [x] `taper(2, 5)` is width `0.006`, opacity `0.3182` (within 0.0001).
  - [x] `taper(0, 1)` is width `0.012`, opacity `0.9` (a single point).
  - [x] `ribbonVertices([[1,0,0], [1,0,-1]], [5,0,0], [0.2, 0.2])` starts with `[1, -0.1, 0]` and `[1, 0.1, 0]` (side `[0, -1, 0]`).
  - [x] Two identical points reuse the previous side vector instead of giving `NaN`.
  - [x] A width of 0 gives both vertices at the point itself.
  - [x] `fadeIn(0, 9)` is `0`, `fadeIn(1, 9)` is `0.4`, `fadeIn(2, 9)` is `0.8`, `fadeIn(8, 9)` is `0.8`; `fadeIn(0, 1)` is `0.8`.
- **Red first:** `taper` and `ribbonVertices`.
- **Visual check:** watch the trail for a few minutes and rotate around it; zoom in on the join with the marker.

## Implementation ideas (optional)
- Vertex count is at most 2 x 1,081, so rebuilding positions every frame is cheap; allocate the buffers once at full capacity and use `setDrawRange`.
- Index the strip as two triangles per segment once at creation; only positions and colours change.
- Ask the `threejs-specialist` agent to check blending with the dark side of the globe (F009).

## Open questions and dependencies
- Decided: the predicted orbit fades in from the ISS.
- Depends on F004 (marker position) and F007 (trail).

## Implementation notes (2026-12-05)
- The newest stored fix is the point the marker is still gliding towards, so with the marker as head the strip drops that point and ends exactly at the marker.
- While time is sped up (F028) the trail is the last 90 minutes from the TLE at the simulated time.
- Unticked acceptance criteria are visual: check them in the browser.
