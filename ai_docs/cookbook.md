# ISS Tracker 3D: project cookbook for Claude Code

This file is the brief for building a 3D ISS tracker with Claude Code. It applies the practices from the Agentic Coding course (context engineering, spec-driven development, TDD, hooks, loops, Docker). Save it as `ai_docs/cookbook.md` in the new repo and start Claude Code with:

> Read @ai_docs/cookbook.md. Do Phase 0 only, then stop and show me what you created.

Work one phase at a time. Do not jump ahead.

> **Project adaptation (2026-12-04):** the backend is **Node 22 + Express 5 + TypeScript** instead of Python + FastAPI, so the whole project is TypeScript and Vitest. Endpoints, caching rules, folders and Docker layout are unchanged, except the web app is published on host port **8081** (set `WEB_PORT` to change it) because 8080 was taken locally. The original brief is kept in `inputs/ISS_TRACKER_COOKBOOK.md`.

---

## 1. What we are building

A browser app that shows the International Space Station orbiting a 3D Earth in real time.

- A textured, rotatable 3D Earth (Three.js).
- An ISS icon at the station's live position, updated every few seconds and moving smoothly in between.
- An info panel: latitude, longitude, altitude (km), speed (km/h), daylight or eclipsed.
- The recent ground track and the predicted next orbit.
- Mouse and keyboard camera controls.
- Runs with one command: `docker compose up --build`.

Out of scope for now: user accounts, databases, mobile apps, other satellites.

## 2. Stack and constraints

- **Frontend:** Vite + TypeScript + Three.js. No React or other UI framework. Plain HTML/CSS for the info panel.
- **Backend:** Node 22 + Express 5 + TypeScript (run directly by Node's type stripping). It fetches and caches upstream data; the browser never calls third-party APIs directly.
- **Tests:** Vitest (frontend, `apps/web/src/**/*.test.ts`), Vitest (backend, `services/api/tests/**/*.test.ts`).
- **Lint and types:** ESLint + Prettier, `tsc --noEmit` in strict mode, for both apps.
- **Containers:** Docker + Docker Compose.
- **No new dependencies** beyond those listed in this file without asking first.

## 3. Data sources

| Source | Use | Notes |
|---|---|---|
| `https://api.wheretheiss.at/v1/satellites/25544` | Live lat, lon, altitude, velocity, visibility | HTTPS, no key. Poll every 5 to 10 seconds from the backend. |
| CelesTrak TLE for NORAD 25544 (`https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle`) | Orbital elements for propagation with `satellite.js` | Smooth per-frame motion and orbit paths. TLEs change a few times a day: cache in the backend for at least 2 hours. |
| Open Notify `http://api.open-notify.org/astros.json` | People currently in space (bonus feature) | HTTP only, so it must go through the backend (a browser on HTTPS would block it as mixed content). |

Verify each endpoint responds before building on it. If one is down, say so instead of inventing data.

## 4. Architecture

```
iss-3d/
├── CLAUDE.md
├── .claude/
│   ├── settings.json          # permissions + hooks
│   └── skills/
│       ├── create-feature/SKILL.md
│       └── implement-feature/SKILL.md
├── ai_docs/
│   ├── cookbook.md            # this file
│   └── features/              # F001_..., F002_... specs
├── docker-compose.yml
├── .env.example               # no real secrets in the repo
├── apps/web/                  # Vite + Three.js, Dockerfile, nginx.conf
└── services/api/              # Express, Dockerfile, tests/
```

**Backend endpoints**
- `GET /api/health` returns `{"status": "ok"}`.
- `GET /api/iss` returns the latest position (cached, refreshed at most every 5 s).
- `GET /api/iss/tle` returns the cached TLE lines.
- `GET /api/astros` returns people in space (cached 1 hour).
- On upstream failure: return the last good value with `"stale": true` and its timestamp, or HTTP 503 if there is none.

**Frontend**
- `src/geo.ts`: pure functions for coordinate conversion (no Three.js imports, fully unit tested).
- `src/scene/`: globe, ISS sprite, track lines, lighting.
- `src/data/`: API client and polling, with a visible notice when the API is unreachable.
- `src/controls.ts`: keyboard and mouse controls.

**Coordinate convention (pin it down with tests)**
- Globe radius `R` in scene units; station radius `r = R * (1 + alt_km / 6371)`.
- `x = r * cos(lat) * cos(lon)`, `y = r * sin(lat)`, `z = -r * cos(lat) * sin(lon)` (lat and lon in radians).
- Lat 0, lon 0 lies on +X; the North Pole lies on +Y. Adjust the texture rotation to match, not the formula.
- Earth stays fixed in lat/lon; day/night comes from moving the sun direction.

**Docker**
- `apps/web/Dockerfile`: multi-stage, `node:22-alpine` builds, `nginx:alpine` serves `dist/`. `nginx.conf` proxies `/api/` to `http://api:8000`, so the browser only talks to its own origin (no CORS, no mixed content).
- `services/api/Dockerfile`: `node:22-alpine`, `node src/index.ts` on port 8000.
- `docker-compose.yml`: services `api` (healthcheck on `/api/health`) and `web` on host port 8080, `web` depends on a healthy `api`.
- `.dockerignore` in both: `node_modules`, `.env`, `.git`, `__pycache__`.

## 5. Working rules for Claude

1. **Spec before code.** Every feature starts with `/create-feature`, which writes `ai_docs/features/FNNN_slug.md` and nothing else. Build only with `/implement-feature FNNN`.
2. **TDD per requirement:** write the test, run it and show it failing (RED), write the minimal code (GREEN), refactor, run the full suite, commit, tick the checkbox in the spec.
3. **Evidence, not claims.** Never say "done" without showing the test, lint and typecheck output.
4. **Hard-coded expected values in tests.** Never compute the expected value with the same formula as the code.
5. **Stay in scope.** Do not add features, files or dependencies a spec does not ask for; list them as open questions instead.
6. **Small commits on feature branches**, message format `feat(F002): live ISS marker`. Never commit to `main` directly.
7. **No secrets** in code, specs or commits. Do not read `.env`.
8. Write in English, without em dashes.

## 6. Phases

### Phase 0: Set up the project (no features yet)

1. `git init`, create `main`, add a `.gitignore` (Node, `.env`, `dist/`, `.claude/worktrees/`, `.claude/settings.local.json`).
2. Write `CLAUDE.md` of about 30 lines: purpose (2 sentences), stack, commands (dev, test, lint, typecheck, `docker compose up --build`), top-level folders, the coordinate convention, the working rules above in short form, and `Details: @ai_docs/cookbook.md`. No style rules (that is the linter's job), no secrets.
3. Write `.claude/settings.json`:
   - `permissions.deny`: `Read(./.env)`, `Read(./.env.*)`, `Bash(git push --force*)`.
   - A `PreToolUse` hook on `Write|Edit` that refuses edits while on `main` and tells Claude to create a feature branch (exit code 2 with a message on stderr).
4. Check that `.claude/skills/create-feature/SKILL.md` exists (I will copy it in). Then create `.claude/skills/implement-feature/SKILL.md` that:
   - takes a spec number or path; asks if missing or ambiguous;
   - aborts if the spec's Tests section is missing or vague, and points to `/create-feature`;
   - runs RED, GREEN, REFACTOR per requirement with the runner named in the spec;
   - commits per requirement and ticks the spec's checkboxes;
   - reports done only when every Definition of Done item is met and the full suite is green;
   - never implements anything outside the spec.
5. Stop and show me the files.

### Phase 1: Walking skeleton in Docker

Create a feature branch. Scaffold `apps/web` (Vite + TypeScript + Three.js, a page that renders a spinning sphere) and `services/api` (Express with `/api/health`), the Dockerfiles, `nginx.conf` and `docker-compose.yml`. Add one smoke test each (Vitest in both). Done when `docker compose up --build` serves the sphere on `http://localhost:8080` and `http://localhost:8080/api/health` returns ok through the nginx proxy. Show the output.

### Phase 2 onward: one feature at a time

For each feature below, in order: I run `/create-feature` with the description, review the spec, then run `/implement-feature`. After each feature, run:

> /goal npm test, npm run lint and npm run typecheck pass in apps/web and in services/api

Then an independent review: ask a fresh subagent to compare the diff against the spec and list gaps, with line references only.

## 7. Feature backlog (input for /create-feature)

| ID | Feature | Key acceptance criteria | Key tests |
|---|---|---|---|
| F001 | Globe | Textured Earth (public-domain NASA Blue Marble), ambient + directional light, starfield, resizes with the window | Scene builds without errors; resize handler updates camera aspect |
| F002 | Coordinate module | `geo.ts` converts lat/lon/alt to scene coordinates per the convention | (0,0,0 km) gives (R,0,0); (90,0,0) gives (0,R,0); (0,90,0) gives (0,0,-R); altitude 6371 km doubles the radius |
| F003 | Backend ISS endpoint | `/api/iss` with 5 s cache and stale fallback | Fixture JSON parsed; second call within TTL makes no upstream request; upstream 500 returns last value with `stale: true`; no cache and upstream down returns 503 |
| F004 | Live ISS marker | ISS icon sprite at the live position, polled every 5 s, eased between updates | Polling interval respected (fake timers); marker position equals `geo.ts` output for a fixture |
| F005 | Info panel | Lat, lon, altitude (km), speed (km/h), daylight/eclipsed, last-updated time | Formatting: 2 decimals for lat/lon, thousands separator for speed; "eclipsed" shown for `visibility: "eclipsed"` |
| F006 | Resilience notice | Visible notice when `/api/iss` fails or returns stale data; never an empty scene | 503 shows the notice; recovery hides it |
| F007 | Orbit paths | Last 90 minutes of positions as a trail; next orbit predicted from the TLE via `satellite.js` | Propagated position at the TLE epoch is within 50 km of a saved reference; trail capped in length |
| F008 | Camera controls | Mouse orbit/zoom (OrbitControls); keys: arrows or WASD orbit, + and - zoom, F follow the ISS, R reset | Key events call the right control functions; zoom clamped to min/max distance |
| F009 | Day/night | Terminator shading from the sun position for the current time | Sun direction at a known date and time matches a reference within 1 degree |
| F010 | Astronauts (bonus) | `/api/astros` via the backend; list shown in a collapsible panel | Fixture parsed; HTTP-only upstream never called from the browser |

## 8. Quality checks before calling the project done

- Mutation check on `geo.ts`: swap sin and cos, then flip the sign of longitude, one at a time. A test must turn red each time. Report CAUGHT or SURVIVED for each.
- `docker compose up --build` from a clean clone works without manual steps.
- The marker visibly moves within 10 seconds; the browser console shows no errors.
- README with: what it is, how to run it, data sources and their terms.

## 9. Later (not today)

- Deploy: the same compose file on any Docker host, or the frontend on Vercel with the API elsewhere (CORS for the exact frontend URL only).
- CI: GitHub Actions running tests, lint and a `claude -p` review on pull requests.
- Reuse `src/controls.ts` and the backend pattern for the airport traffic viewer.
