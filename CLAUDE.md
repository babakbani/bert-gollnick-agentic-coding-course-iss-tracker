# CLAUDE.md

Guidance for Claude Code in this repository. Keep this file lean: details live in the feature specs.

## Problem

<!-- TODO: what we are building and why, in 2-4 sentences. -->
A browser-based 3D ISS tracker, built as an agentic coding training project.

## Proposed outcomes

<!-- TODO: what "done" looks like, as observable results. -->

## Stack

- **Frontend:** Vite + three.js (plain ES modules, no framework). Entry `src/main.js`, scene code in `src/scene/`.
- **Server:** Node.js 22 + Express 5 (`server/`): serves the built `dist/` and the `/api/*` routes.
- **Tests:** Vitest, files named `*.test.js` next to the code they test.
- **Runtime:** Docker; tests run inside the image build, so a red test fails `docker compose up --build`.

## Commands

| Command | What it does |
|---|---|
| `./scripts/up.sh` | `docker compose up --build -d`, app on http://localhost:3000 |
| `./scripts/down.sh` | `docker compose down` |
| `./scripts/test.sh` | Run the unit tests inside Docker |
| `npm run dev` | Vite on http://localhost:5173 + API on :3000 (Vite proxies `/api`) |
| `npm test` / `npm run test:watch` | Vitest once / in watch mode |
| `npm run build` | Production build to `dist/` |

## Workflow: spec, then red/green

1. `/create-feature <idea>` writes `ai_docs/features/FNN_name.md` (spec only, with concrete tests).
2. `/implement-feature FNN` writes the tests first (red), then the code (green), then refactors and runs the build.
3. `/council <question>` gets five independent views on a decision before speccing it.

Never weaken or skip a test to get green. Run `npm test` before saying a change is done.

## Agents (`.claude/agents/`)

- `threejs-specialist`: scenes, cameras, orbits, render performance.
- `test-engineer`: turns acceptance criteria into failing tests; test-only edits.
- `code-improver`: read-only code review.
- Council (read-only): `tech-optimist`, `risk-analyst`, `user-advocate`, `business-strategist`, `ethics-critic`.

## Conventions

- Keep maths and data logic (lat/lon to 3D, parsing API data, time) in pure functions with no three.js or DOM, so they are unit-testable in Node. See `src/scene/geo.js`.
- Scene axes: Y-up; lat 0 / lon 0 is +Z, lon 90E is +X; the Earth's radius is 1 scene unit.
- Browser code calls only our own `/api/*`; any third-party API goes through `server/`.
- Secrets live only in `.env` (git-ignored; template in `.env.example`) and are read only by `server/`. Never put a key in `src/` or in a `VITE_*` variable: those are shipped to the browser.
- No em dashes in docs and specs.

## Features

Specs live in `ai_docs/features/` (`F01_...md`, `F02_...md`, ...). <!-- TODO: list them here as they are written. -->

## Constraints and known gaps

<!-- TODO -->
