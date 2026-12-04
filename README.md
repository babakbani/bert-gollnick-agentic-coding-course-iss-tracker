# ISS Tracker

![ISS Tracker: the International Space Station on its orbit around a 3D Earth, surrounded by space debris and satellites, with the Sun, Moon, Mercury and Venus in the sky, layer toggles along the top, the people in space on the right and live position, altitude and speed along the bottom](docs/images/iss-tracker-screenshot-2026-12-04.png)

A browser app that shows the International Space Station orbiting a 3D Earth in real time, along with the satellites and debris around it and the Sun, Moon and planets in their real directions. Built with three.js (`apps/web`) and a small Node/Express API (`services/api`) that fetches and caches all outside data, so the browser only ever talks to its own server.

## Run it

**You need:** [Docker](https://docs.docker.com/get-docker/) with Docker Compose, and Git.

```bash
git clone https://github.com/babakbani/bert-gollnick-agentic-coding-course-iss-tracker.git
cd bert-gollnick-agentic-coding-course-iss-tracker
./scripts/up.sh      # same as: docker compose up --build -d
```

Open **http://localhost:8081**. To stop it:

```bash
./scripts/down.sh    # same as: docker compose down
```

- **Different port:** copy `.env.example` to `.env` and set `WEB_PORT` (default 8081).
- **First start:** the Docker build runs the typecheck and all unit tests, so a failing test stops the build. The first time you turn on Debris or Satellites, the API downloads the data from CelesTrak (a few seconds); after that it is stored in SQLite on the `sat-data` Docker volume and survives restarts.
- **Logs:** `docker compose logs -f api` shows any upstream failures.
- **Vercel:** the deployed frontend shows the globe, day/night and the Sky layer. Live ISS data, orbits, the crew list, debris and satellites need the API, which currently runs only in Docker.

### Develop without Docker

Needs Node.js 22.

```bash
(cd services/api && npm install && npm run dev)   # API on :8000
(cd apps/web && npm install && npm run dev)       # http://localhost:5173, proxies /api to :8000
./scripts/test.sh                                 # typecheck + tests for both apps
./scripts/test.sh --docker                        # the same, inside the Docker images
```

## Features

Each feature has a spec in [`ai_docs/features/`](ai_docs/features/) and was built test-first.

| | Feature | What you get | Data and tech |
|---|---|---|---|
| F001 | Globe | NASA Blue Marble Earth, starfield, lighting; resizes with the window | three.js sphere with a 3840 x 1920 public-domain texture served by nginx; 3,000 stars generated in the browser |
| F002 | Coordinates | Tested lat/lon/altitude to 3D conversion that everything else uses | Pure TypeScript in `geo.ts`, no network; pinned by a mutation check |
| F003 | ISS API | `GET /api/iss`: the current ISS position | Express calls wheretheiss.at over HTTPS (JSON), caches 5 s, 15 s timeout, one retry; on failure serves the last value with `stale: true`, or HTTP 503 if it has none |
| F004 | Live ISS marker | The ISS moves on the globe, gliding between updates | The browser polls `/api/iss` every 5 s (`fetch`, JSON, same origin) and eases the marker between readings |
| F005 | Info panel | Latitude, longitude, altitude (km), speed (km/h), sunlight (daylight or eclipsed) and last-updated time | Uses the same 5 s `/api/iss` reading as F004 (no extra calls); all values come from wheretheiss.at, formatted in the browser |
| F006 | Resilience notice | A notice when live data is stale or unavailable | When `/api/iss` fails or is stale, the marker keeps moving along the orbit predicted from the TLE |
| F007 | Orbit paths | Trail of the last 90 minutes and the predicted next orbit | `GET /api/iss/tle` (CelesTrak TLE, cached 2 h); the browser runs SGP4 with satellite.js, refreshes the TLE every 30 min and the prediction every 10 min |
| F008 | Camera controls | Mouse and keyboard orbit, zoom, follow the ISS, reset | three.js OrbitControls plus a tested key map |
| F009 | Day/night | The real Sun lights the Earth, with a night side | Sun position computed in the browser from the clock, every minute; no network |
| F010 | People in space | Collapsible panel listing who is in space, grouped by craft | `GET /api/astros`: Open Notify, cached 1 h; the browser asks once an hour |
| F011 | Layer toggles | Toolbar buttons to show or hide each layer | Choices saved in `localStorage` |
| F012 | Quiet Glass UI | Frosted-glass panels, amber accent, Inter font | CSS design tokens from the Claude Design file; self-hosted font |
| F013 | Spacewalk | A cartoon astronaut tethered to the ISS | Self-made SVG sprite, animated per frame |
| F014 | Satellite data | `GET /api/satellites?group=...` | CelesTrak satellite groups (refreshed at most every 2 h) and catalogue (daily), stored in SQLite (`node:sqlite`) on a Docker volume |
| F015 | Debris | About 2,700 debris pieces from four major break-ups, at their true relative altitudes | Positions computed with SGP4 once a second in a Web Worker; one three.js draw call |
| F016 | Satellites | Pick a group: Brightest, GPS, OneWeb, Starlink or All active (about 15,800) | Same pipeline as F015; the chosen group is remembered |
| F017 | Hover card | Hover over a dot for its name, operator (e.g. SpaceX), country, status, launch date and orbit | CelesTrak catalogue fields plus a small operator lookup table; nothing extra is fetched on hover |
| F018 | Sky | Sun, Moon and planets in their real directions right now | Computed in the browser from published formulas, updated every minute; checked against NASA JPL Horizons |
| F019 | Mobile mode | Compact layout on phones; heavy layers start off there | CSS breakpoints plus a tested viewport rule |

Debris, Satellites and Sky start off; turn them on in the toolbar.

### Live data: what is polled, and how

```
browser ──HTTP, same origin──> nginx (web) ──/api/──> Express API (Node 22) ──HTTPS/HTTP──> wheretheiss.at, CelesTrak, Open Notify
```

The browser never calls a third-party API. It asks our own server, and the Express API fetches from the outside services using Node's built-in `fetch`, keeps a cached copy, and fetches again only when the copy is older than its limit and someone asks for it. So many open tabs still cause at most one upstream call per period.

| Data | Upstream API | Protocol and format | Browser asks our API | API refreshes upstream | API key | Cost and terms |
|---|---|---|---|---|---|---|
| ISS position, altitude, speed, sunlight | [wheretheiss.at](https://wheretheiss.at/w/developer) `/v1/satellites/25544` | HTTPS, JSON | Every 5 s | At most every 5 s (15 s timeout, one retry) | None | Free; rate limit 350 requests per 5 minutes, we use at most 60 |
| ISS orbital elements (TLE) | [CelesTrak](https://celestrak.org/) GP, `CATNR=25544` | HTTPS, TLE text | Every 30 min | At most every 2 h | None | Free; CelesTrak asks for each data set to be downloaded no more than once every 2 hours |
| Satellite and debris orbits | CelesTrak GP groups | HTTPS, TLE text | When a layer is turned on, then every 2 h | At most every 2 h per group, stored in SQLite | None | Free; same 2-hour guidance |
| Satellite catalogue (owner, type, launch) | CelesTrak `satcat.csv` | HTTPS, CSV (about 7 MB) | With the groups above | At most once a day, stored in SQLite | None | Free |
| People in space | [Open Notify](http://open-notify.org/) `astros.json` | HTTP only, JSON | Every hour | At most every hour | None | Free; HTTP only, which is why it must go through our server (a browser on HTTPS would block it) |
| Sun, Moon, planets | None (computed in the browser) | Not applicable | Not applicable | Not applicable | None | Free |

No API keys are needed anywhere. If one is added later, it goes in `.env` (git-ignored), is read only by `services/api`, and never reaches the browser.

## Controls

| Input | Action |
|---|---|
| Drag / scroll | Orbit / zoom |
| Arrow keys or WASD | Orbit |
| `+` / `-` | Zoom |
| `F` | Follow the ISS |
| `R` | Reset the view |
| Hover a dot (tap on touch screens) | Identify a satellite or debris piece; `Esc` hides the card |

## Data sources

- [Where the ISS at?](https://wheretheiss.at/w/developer): live ISS position (rate limit 350 requests per 5 minutes; polled at most every 5 s by the API).
- [CelesTrak](https://celestrak.org/): ISS orbital elements, satellite and debris groups (refreshed at most every 2 hours) and the satellite catalogue (daily). Please respect CelesTrak's [usage guidance](https://celestrak.org/NORAD/documentation/gp-data-formats.php).
- [Open Notify](http://open-notify.org/): people in space. It can lag behind real crew changes.
- Sun, Moon and planets are computed in the browser from published formulas (JPL *Approximate Positions of the Planets*, a low-precision lunar series) and checked against [NASA JPL Horizons](https://ssd.jpl.nasa.gov/horizons/).

## How we built this with Claude

This was a training project for an agentic coding course. Claude Code wrote the code; the person in charge set direction, made the decisions and reviewed the results. These are the steps we took.

### 1. Set up the project for Claude

- Borrowed the setup from an earlier project (a Kanban board): Docker scripts, a lean `CLAUDE.md`, skills in `.claude/skills/` and agent personas in `.claude/agents/`.
- Added a `.gitignore` and `.env.example` first, so secrets in `.env` never reach GitHub.

### 2. Follow a cookbook

The course brief ([`ai_docs/cookbook.md`](ai_docs/cookbook.md), original in `inputs/`) describes the app, the stack, the rules and a 10-feature backlog, in phases. We worked one phase at a time and adapted it where it made sense:
- **Node/Express instead of Python/FastAPI**, so the whole project is TypeScript with one test runner (Vitest). The endpoints and caching rules stayed the same.
- **Two services, as the brief asks:** nginx serves the web app and forwards `/api/` to the Express API, so the browser only talks to its own server.
- **Port 8081** instead of 8080, which was taken locally.
- **Phase 1** was a walking skeleton: a spinning sphere and `/api/health`, running in Docker.

### 3. Write a spec for every feature with `/create-feature`

`/create-feature <description>` writes one spec, `ai_docs/features/FNNN_name.md`, and nothing else: goal, requirements, acceptance criteria, affected files and, most importantly, **concrete test cases with hard-coded expected values**. Open questions go to the person, not into guesses. F001 to F010 came from the cookbook backlog; F011 to F019 came from ideas along the way (layer toggles, spacewalk, satellites, debris, hover card, sky, mobile).

### 4. Design the look with Claude Design

![Three UI directions made with Claude Design: A. Mission Control, B. Quiet Glass, C. Night Atlas](docs/images/design-directions.png)

Claude Design produced three UI directions, each covering the same panels (marker, info panel, notice, orbit, controls hint, crew panel, toolbar):
- **A. Mission Control:** blue, monospace telemetry.
- **B. Quiet Glass:** frosted panels, amber accent, Inter.
- **C. Night Atlas:** a light serif side panel next to the globe.

We picked **B**. Its design file is saved in [`ai_docs/design/quiet-glass.dc.html`](ai_docs/design/quiet-glass.dc.html), and spec F012 turned it into design tokens and styles.

### 5. Build each spec with `/implement-feature` (test-driven)

`/implement-feature FNNN` builds one spec in a fixed loop:
1. **Baseline:** run every test first, so we know the starting point is green.
2. **Red:** write the spec's tests and run them to watch them fail for the expected reason.
3. **Green:** write the smallest code that makes them pass.
4. **Refactor:** tidy up with the tests still green.
5. **Build check:** typecheck, production build and `docker compose up --build`. The Docker images run the tests too, so a red test stops the build.
6. **Update the spec:** set it to Implemented, tick the test cases, and list what can only be checked by eye in the browser.

We iterated until everything passed: about 160 web tests and 33 API tests now. Some examples of what the tests caught or pinned down:
- **Mutation check:** we broke the coordinate code on purpose six ways, and a test failed each time.
- **Earth's shape:** the ISS altitude test failed at 440.08 km, which turned out to be real (Earth is slightly flattened), so the expected range was widened and documented.
- **Planet positions:** checked against NASA JPL Horizons to within 1 degree.

### 6. Ship straight to `main`

The plan was a feature branch and a pull request for every change. With a 2pm deadline we skipped pull requests and pushed straight to `main`. Vercel deploys the frontend on every push.

### 7. Agents and parallel sessions

`.claude/agents/` holds personas that Claude Code can hand a task to, each with its own instructions and tools:

| Agent | Role |
|---|---|
| `test-engineer` | Writes failing tests from a spec's acceptance criteria (the "red" step) and reviews test coverage |
| `threejs-specialist` | 3D rendering, cameras, lighting and performance |
| `code-improver` | Read-only code review with suggested improvements |
| `tech-optimist`, `risk-analyst`, `user-advocate`, `business-strategist`, `ethics-critic` | The five advisors that `/council` asks in parallel about a decision |

What this setup does and does not do:
- An agent runs when a Claude session calls it, or when you ask for it by name. It does not watch GitHub, pick up pull requests or work on its own.
- In this build, most of the work was done directly in the main Claude session. Two features, F012 (Quiet Glass) and F019 (mobile mode), were built by a second Claude session working on the same repository at the same time.
- There is no dedicated bug-hunter or QA agent yet.

To have Claude work on pull requests, there are three options:
- **`/code-review`** in Claude Code reviews the current changes or a pull request for bugs.
- **`/ship`** commits, pushes and opens a pull request. **`/steward`** watches an open pull request and fixes CI failures and review comments until it is merged; a person still does the merge.
- **A GitHub Action** that runs Claude on every pull request. This is listed as "Later" in the cookbook.

## Credits

- Earth texture: NASA Goddard Space Flight Center, *Blue Marble: Land Surface, Shallow Water, and Shaded Topography* ([NASA Visible Earth](https://visibleearth.nasa.gov/images/57752)), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg). Public domain.
- Font: [Inter](https://rsms.me/inter/) 4.1 by Rasmus Andersson and The Inter Project Authors, under the SIL Open Font License 1.1 (`apps/web/public/fonts/OFL.txt`).
- ISS and astronaut icons: made for this project.

This project is not affiliated with or endorsed by NASA.

See `CLAUDE.md` and `ai_docs/cookbook.md` for the workflow and conventions.
