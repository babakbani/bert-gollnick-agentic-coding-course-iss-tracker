# CLAUDE.md

## Purpose
A browser app that shows the International Space Station orbiting a 3D Earth in real time, built as an agentic coding training project. Details: @ai_docs/cookbook.md

## Stack
- **Web** (`apps/web/`): Vite + TypeScript (strict) + three.js, no UI framework. Served by nginx, which proxies `/api/` to the API.
- **API** (`services/api/`): Node 22 + Express 5 + TypeScript, run directly by Node (no build step). Fetches and caches upstream data; the browser never calls third-party APIs.
- **Tests:** Vitest in both apps. **Containers:** Docker Compose (`api` + `web`).
- No new dependencies without asking first.

## Commands
| Command | What it does |
|---|---|
| `./scripts/up.sh` / `./scripts/down.sh` | `docker compose up --build -d` / `docker compose down`. App on http://localhost:8081 |
| `./scripts/test.sh` (`--docker`) | Typecheck + tests for both apps, locally (or inside the images) |
| `npm run dev` in `services/api`, then in `apps/web` | API on :8000, web on http://localhost:5173 (Vite proxies `/api`) |
| `npm test`, `npm run typecheck` | In either app folder |

Images run typecheck and tests during the build, so a red test fails `docker compose up --build`.

## Coordinate convention (pinned by `apps/web/src/geo.test.ts`)
`x = r cos(lat) cos(lon)`, `y = r sin(lat)`, `z = -r cos(lat) sin(lon)`, `r = R (1 + alt_km / 6371)`. Lat 0 / lon 0 is +X, North Pole +Y, lon 90E is -Z. Earth stays fixed; rotate the texture, not the formula. Day/night comes from moving the sun. The visible turn is the camera circling (F028); anything that shows a moment in time (Sun, Sky, satellites, simulated ISS, time zones) reads the app clock in `apps/web/src/simClock.ts`, not `Date.now()`.

## Working rules
1. Spec before code: `/create-feature` writes `ai_docs/features/FNNN_slug.md`; build only with `/implement-feature FNNN`.
2. TDD: show the test failing (red), minimal code (green), refactor, full suite green.
3. Evidence, not claims: show test and typecheck output before saying done.
4. Tests hard-code expected values; never recompute them with the code's formula.
5. Stay in scope; list extras as open questions.
6. Feature branches only, never commit to `main`. Messages like `feat(F004): live ISS marker`.
7. Secrets only in `.env` (git-ignored, template `.env.example`), read only by `services/api`. Never in `apps/web` or `VITE_*` variables. Do not read `.env`.
8. English, no em dashes.

## Agents (`.claude/agents/`)
`threejs-specialist` (3D work), `test-engineer` (writes failing tests), `code-improver` (read-only review), and the `/council` advisors: `tech-optimist`, `risk-analyst`, `user-advocate`, `business-strategist`, `ethics-critic`.

## Features
Backlog in the cookbook, section 7. Specs in `ai_docs/features/` (F001 to F035 and F037 to F042 implemented as of 2026-12-08).
