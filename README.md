# ISS Tracker

![ISS Tracker in motion: a blue wireframe globe with the ISS on its orbit gets its Earth skin, then a glowing atmosphere, then day and night with an orange twilight band across Africa and city lights across Europe; then about 2,700 pieces of debris rain in from space and bounce into place, and finally all active satellites appear around the Earth](docs/images/screenshots/iss-tracker-demo.gif)

▶ **[Watch it in full resolution on YouTube](https://youtu.be/gXjOLf0MX74)** (13 s, 1600 x 1000)

A browser app that shows the International Space Station orbiting a 3D Earth in real time, along with the satellites and debris around it and the Sun, Moon and planets in their real directions. You can ride along with the station, tell satellite groups and debris clouds apart by colour, show real time zones, speed time up to watch a whole day pass in 24 seconds, and raise the graphics from a plain Earth to one with a glowing atmosphere, a twilight band and city lights at night. Built with three.js (`apps/web`) and a small Node/Express API (`services/api`) that fetches and caches all outside data, so the browser only ever talks to its own server.

I built it with Claude Code during Bert Gollnick's Agentic Coding course, spec-first and test-driven: see [How I built this with Claude Code](#how-i-built-this-with-claude-code).

**Contents:** [How I built this with Claude Code](#how-i-built-this-with-claude-code) · [Run it](#run-it) · [Features](#features) · [Controls](#controls) · [Tools used](#tools-used) · [Architecture](#architecture-and-project-constraints) · [Decisions](#decisions-and-trade-offs) · [Credits](#credits) · [References](#references)

## How I built this with Claude Code

I built this app to learn agentic coding: building software by directing AI agents rather than typing every line myself. Claude Code wrote the code; I set the direction, made the decisions, reviewed the results in the running app, and turned what I saw into the next spec. It is part of my portfolio of what I am learning to build with Claude Code. These are the steps I took.

**Slide walkthrough:** the whole story in 5 slides. Click any slide to open the [walkthrough PDF](docs/iss-tracker-walkthrough.pdf) in GitHub's viewer.

<p>
<a href="docs/iss-tracker-walkthrough.pdf"><img src="docs/images/walkthrough-1.jpg" alt="Slide 1: ISS Tracker 3D title slide" width="19%"></a>
<a href="docs/iss-tracker-walkthrough.pdf"><img src="docs/images/walkthrough-2.jpg" alt="Slide 2: Plan and set up" width="19%"></a>
<a href="docs/iss-tracker-walkthrough.pdf"><img src="docs/images/walkthrough-3.jpg" alt="Slide 3: Specs and design" width="19%"></a>
<a href="docs/iss-tracker-walkthrough.pdf"><img src="docs/images/walkthrough-4.jpg" alt="Slide 4: Build in AI-Sprints" width="19%"></a>
<a href="docs/iss-tracker-walkthrough.pdf"><img src="docs/images/walkthrough-5.jpg" alt="Slide 5: Ship and reflect" width="19%"></a>
</p>

### The workflow at a glance

![Workflow: from spec to production with Scrum sprints, Claude Code and agentic coding. Plan, Design and the Product backlog lead into an AI-Sprint of Sprint planning, Sprint backlog, Build, Verify locally, Push, CI, CD and Sprint review. A red arrow returns from CI to Build when CI fails and a dark green arrow goes from CI to CD when it passes; a Sprint retro loops back to planning, a daily scrum runs during the sprint, and review feedback returns to the backlog as new specs. Project steps are orange, AI-Sprint steps are light blue and the final product is dark](docs/images/workflow-ai-sprint.png)

**Colours:** orange boxes are project steps done once, light blue boxes are AI-Sprint steps repeated every sprint, and the dark box is the outcome.

> **Note:** this project does not have step 9 (CI) yet, so the diagram draws it dashed. It is easy to add later as a new spec: a short GitHub Actions workflow that runs `./scripts/test.sh` on every push and pull request, so a failing test (red arrow) goes back to Build and only a passing one (dark green arrow) reaches production.

How it maps:
- **Scrum** ([what is a Sprint](https://www.scrum.org/resources/what-is-a-sprint-in-scrum)): the specs are the **product backlog**. Each **AI-Sprint** picks some of them in **sprint planning**, builds them, and ends with a **sprint review** and a **sprint retro**. Review feedback becomes new specs; the retro improves how Claude works (CLAUDE.md, skills, rules).
- **Scrum team:** I am the product owner; Claude Code and its agents are the developers. The **daily scrum** is Claude's status report after each feature.
- **CI/CD:** today every Docker build runs the typecheck and all tests on my machine (step 7), and every push to `main` deploys the frontend on Vercel (step 10). Step 9 would add the same checks on GitHub.
- **Definition of done:** the spec's tests are green, the typecheck is clean, and the spec is ticked.

**Agentic coding practices at each step:**

| Step | Practice |
|---|---|
| 1. Plan | Give Claude context, not just a request: a lean `CLAUDE.md`, the cookbook, and clear rules (no secrets in the browser, no new dependencies without asking). |
| 2. Design | Ask for several options, compare them, then decide myself. |
| 3. Product backlog | Spec before code: one feature per spec, concrete tests with hard-coded expected values. |
| 4. Sprint planning | Set the sprint goal, answer the specs' open questions, and split the work into phases so no session overloads Claude's context window. |
| 5. Sprint backlog | One spec at a time. |
| 6. Build | Test-driven: watch the test fail first, then write the smallest code that passes. Hand specialist work to agents (`test-engineer`, `threejs-specialist`) and pick the model for the job. Stay in scope. |
| 7. Verify locally | Evidence, not claims: show test and typecheck output before calling anything done. |
| 8. Push | Small commits on a feature branch that name the feature (`feat(F014-F018): ...`), then a pull request into `main`. No secrets in commits. |
| 9. CI (not built yet) | Let a machine repeat the checks on every push, so nothing reaches `main` untested. |
| 10. CD | Deploy automatically, and only what passed: the definition of done is met. |
| 11. Sprint review | Check by eye what tests cannot (the 3D view). Turn feedback into new specs rather than ad hoc changes. |
| Sprint retro | Turn lessons into rules: update `CLAUDE.md`, the skills and the settings. |

### 1. Set up the project for Claude

- I borrowed the setup from an earlier project (a Kanban board): Docker scripts, a lean `CLAUDE.md`, skills in `.claude/skills/` and agent personas in `.claude/agents/`.
- I added a `.gitignore` and `.env.example` first, so secrets in `.env` never reach GitHub.

### 2. Follow a cookbook

The course brief ([`ai_docs/cookbook.md`](ai_docs/cookbook.md), original in `inputs/`) describes the app, the stack, the rules and a 10-feature backlog, in phases. I worked through it one phase at a time and adapted it where it made sense:
- **Node/Express instead of Python/FastAPI**, so the whole project is TypeScript with one test runner (Vitest). The endpoints and caching rules stayed the same.
- **Two services, as the brief asks:** nginx serves the web app and forwards `/api/` to the Express API, so the browser only talks to its own server.
- **Port 8081** instead of 8080, which was taken locally.
- **Phase 1** was a walking skeleton: a spinning sphere and `/api/health`, running in Docker.

### 3. Write a spec for every feature with `/create-feature`

`/create-feature <description>` writes one spec, `ai_docs/features/FNNN_name.md`, and nothing else: goal, requirements, acceptance criteria, affected files and, most importantly, **concrete test cases with hard-coded expected values**. Open questions come to me, not into guesses. F001 to F010 came from the cookbook backlog; F011 to F048 came from my own ideas and from bugs I found along the way (layer toggles, spacewalk, satellites, debris, hover card, sky, mobile, debris size, altitude rings, animated reset, Docker names, ISS lock view, satellite profiles, time zones, time speed-up, tapered trail, card pictures, debris and satellite colours, Earth skin, a new ISS icon, debris dropping in, a graphics menu with atmosphere and city lights, smooth motion at high speed, instant debris and satellites). Bug fixes get a spec too, for example F041 (trail moving in spurts) and F043 (gray line in the Pacific).

### 4. Design the look with Claude Design

![Three UI directions made with Claude Design: A. Mission Control, B. Quiet Glass, C. Night Atlas](docs/images/design-directions.png)

Claude Design produced three UI directions, each covering the same panels (marker, info panel, notice, orbit, controls hint, crew panel, toolbar):
- **A. Mission Control:** blue, monospace telemetry.
- **B. Quiet Glass:** frosted panels, amber accent, Inter.
- **C. Night Atlas:** a light serif side panel next to the globe.

I picked **B**. Its design file is saved in [`ai_docs/design/quiet-glass.dc.html`](ai_docs/design/quiet-glass.dc.html), and spec F012 turned it into design tokens and styles.

### 5. Build each spec with `/implement-feature` (test-driven)

`/implement-feature FNNN` builds one spec in a fixed loop:
1. **Baseline:** run every test first, so I know the starting point is green.
2. **Red:** write the spec's tests and run them to watch them fail for the expected reason.
3. **Green:** write the smallest code that makes them pass.
4. **Refactor:** tidy up with the tests still green.
5. **Build check:** typecheck, production build and `docker compose up --build`. The Docker images run the tests too, so a red test stops the build.
6. **Update the spec:** set it to Implemented, tick the test cases, and list what can only be checked by eye in the browser.

I iterated with Claude until everything passed: 406 web tests and 52 API tests now (48 features). Some examples of what the tests caught or pinned down:
- **Mutation check:** I had Claude break the coordinate code on purpose six ways, and a test failed each time.
- **Earth's shape:** the ISS altitude test failed at 440.08 km, which turned out to be real (Earth is slightly flattened), so the expected range was widened and documented.
- **Planet positions:** checked against NASA JPL Horizons to within 1 degree.

Tests did not catch everything. I found these by looking at the running app, then had them fixed through a spec:
- **Trail in spurts (F041):** the marker moved every frame, but the trail only once a second.
- **Jumping camera (F042):** pressing `F` moved the view 464 pixels in one frame; now it is at most 11.
- **Gray line at 180 degrees (F043):** it looked like the date line, but the right edge of the Earth picture was damaged.

### 6. Ship through feature branches

Every change gets its own branch, for example `feat/F019-mobile-responsive` or `feat/F020-debris-size` (one branch can carry a batch of specs). Claude Code works and commits only there. To ship:
1. Commit on the feature branch, with a message that names the feature (`feat(F030): ...`).
2. Push the branch to GitHub.
3. Open a pull request into `main` (on GitHub, or with `gh pr create`). Vercel builds a preview of it.
4. Merge the pull request, then delete the branch, locally and on GitHub.

From F046 on, changes reach `main` through pull requests. Before that, branches were fast-forwarded into `main` (`git merge --ff-only`) after I reviewed the work in the Claude session; for the 2pm deadline I briefly skipped branches and pushed straight to `main`. Vercel deploys the frontend on every push to `main`.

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
- In this build, I did most of the work directly in the main Claude session. Two features, F012 (Quiet Glass) and F019 (mobile mode), were built by a second Claude session working on the same repository at the same time.
- There is no dedicated bug-hunter or QA agent yet.

To have Claude work on pull requests, there are three options:
- **`/code-review`** in Claude Code reviews the current changes or a pull request for bugs.
- **`/ship`** commits, pushes and opens a pull request. **`/steward`** watches an open pull request and fixes CI failures and review comments until it is merged; I still do the merge myself.
- **A GitHub Action** that runs Claude on every pull request. This is listed as "Later" in the cookbook.

[Back to top](#iss-tracker)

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
- **First start:** the Docker build runs the typecheck and all unit tests, so a failing test stops the build. When the API starts, it downloads the debris and satellite data from CelesTrak in the background (about a minute the very first time), so turning on Debris or Satellites is instant (F048). The data is stored in SQLite on the `iss-tracker-sat-data` Docker volume and survives restarts.
- **Logs:** `docker compose logs -f api` shows any upstream failures.
- **Names in Docker Desktop:** the group is `iss-tracker`, with the containers `iss-tracker-web-frontend` (Web Front-end) and `iss-tracker-backend-api` (Back-end & API), and the volume `iss-tracker-sat-data`. Only one copy of the app can run at a time.
- **Upgrading from before these names:** run `./scripts/down.sh` on the old version first, so the old containers do not linger. The old cache volume can then be removed with `docker volume rm bert-gollnick-agentic-coding-course-iss-tracker_sat-data`; the new one fills itself on first use.
- **Vercel:** the deployed frontend shows the globe (with or without its Earth skin), the Graphics menu (atmosphere and city lights), day/night, the Sky and Time zones layers, the Earth's turn and time speed controls, and the hover-card pictures, because none of these need the API. Live ISS data, orbits, the crew list, debris and satellites need the API, which currently runs only in Docker.

### Developing without Docker (optional)

This project was built and run with Docker (above). If you are developing without Docker, you need Node.js 22 and two terminals, because each `npm run dev` keeps running:

```bash
# Terminal 1: the API on port 8000, restarts when you edit a file
cd services/api && npm install && npm run dev

# Terminal 2: the web app on http://localhost:5173, forwards /api to port 8000
cd apps/web && npm install && npm run dev
```

In this mode the Debris and Satellites layers do not work yet: their SQLite cache is set up for the Docker volume (`/data`). Everything else works.

To run the typecheck and all tests, with or without Docker:

```bash
./scripts/test.sh            # on your machine (needs Node.js 22)
./scripts/test.sh --docker   # inside the Docker images
```

## Features

**Highlights**

- **Live ISS:** its real position, altitude and speed, with a trail behind it and the predicted next orbit ahead. Follow it with `F` or ride along with `L`.
- **Satellites and debris:** up to about 15,800 active satellites and about 2,700 debris pieces, at their true relative heights. Debris rains in from space and bounces into place when you turn it on.
- **Colours that mean something:** every satellite group and debris cloud has its own colour, on the globe and in its menu (see below).
- **Hover cards:** point at a dot for its name, owner, purpose, status, altitude and speed, as far as they are known, with a small pixel-art picture.
- **Time controls:** run time at 60x, 600x or 3600x. The Sun, sky, satellites, ISS and time zones all stay in step, and everything glides smoothly even at 3600x.
- **Graphics menu:** Basic, Atmosphere or Full. Atmosphere adds a thin glowing rim and a soft orange twilight band; Full adds NASA's city lights on the night side.
- **Earth skin:** turn the Earth picture off to see the blue wireframe globe the project started with.

**Colour key**

| Layer | Dots | Colour |
|---|---|---|
| Debris | Fengyun 1C (2007 anti-satellite test) | Coral |
| Debris | Cosmos 2251 (2009 collision with Iridium 33) | Pink |
| Debris | Iridium 33 (2009 collision with Cosmos 2251) | Green |
| Debris | Cosmos 1408 (2021 anti-satellite test) | Violet |
| Satellites | Starlink | Soft grey-white |
| Satellites | OneWeb | Cyan |
| Satellites | GPS | Yellow |
| Satellites | All others | Blue |

**All 48 features:** each has a spec in [`ai_docs/features/`](ai_docs/features/) and was built test-first.

<details>
<summary>Show the full feature table (F001 to F048)</summary>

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
| F016 | Satellites | Pick a group: Visible by eye (the brightest, seen without a telescope), GPS, OneWeb, Starlink or All active (about 15,800) | Same pipeline as F015; the chosen group is remembered |
| F017 | Hover card | Hover over a dot for its name, operator (e.g. SpaceX), country, status, launch date and orbit (extended by F026 and F030) | CelesTrak catalogue fields plus a small operator lookup table; nothing extra is fetched on hover |
| F018 | Sky | Sun, Moon and planets in their real directions right now | Computed in the browser from published formulas, updated every minute; checked against NASA JPL Horizons |
| F019 | Mobile mode | Compact layout on phones; heavy layers start off there | CSS breakpoints plus a tested viewport rule |
| F020 | Debris size | Bigger dots for bigger debris; "Radar size" on the hover card | CelesTrak catalogue radar cross section (RCS), banded small, medium and large |
| F021 | Altitude rings | Labelled rings at the globe's edge for the ISS, 800 km, 2,000 km, GPS and geostationary heights | Drawn every frame at the visible edge; an Altitude layer |
| F022 | Animated reset | `R` glides back to the start view, speeding up then slowing down, zooming in or out on the way | Tested easing; jumps instead when the system asks for reduced motion |
| F023 | Docker names | Readable container, image and volume names in Docker Desktop | `docker-compose.yml` names and labels |
| F024 | Toolbar order | ISS and Spacewalker side by side, Astronauts last | Layer order in `layers.ts` |
| F025 | ISS lock view | `L` rides along behind the ISS while the Earth flows beneath it | Chase camera from the TLE's direction of travel |
| F026 | Satellite profile | Hover card with owner, purpose, plain-word status, launch date, speed and orbit period | Catalogue fields (including period) plus name rules for purpose |
| F027 | Time zones | Real time zone borders with each zone's local time | Natural Earth (public domain), prepared to a 953 KB file loaded the first time the layer is turned on |
| F028 | Earth turn and time speed | The view turns once per sidereal day; pause with `P`; run time at 1x, 60x, 600x or 3600x, then back to Live | One app clock drives the Sun, Sky, satellites, ISS and time zones; while not live the ISS is computed from its TLE |
| F029 | Tapered trail | The ISS trail narrows and fades behind it like a comet tail; the predicted orbit fades in | A camera-facing ribbon mesh with per-vertex opacity |
| F030 | Card pictures | The hover card shows a pixel-art satellite (floating), rocket stage (tumbling) or rock (turning) | Three self-drawn 32 x 32 PNGs made by `scripts/make-card-icons.py`; CSS animations, still when reduced motion is on |
| F031 | Trail fix | The ISS trail stays a curve while time is sped up and after a hidden tab, never a straight line through the Earth | Live readings no longer replace the simulated trail; a far marker is never joined |
| F032 | Readable hover card | The hover card has a dark background at 70% opacity and white text, readable over clouds and ice | Text contrast checked over a pure white background (6.7:1) |
| F033 | Tilted follow view | In follow mode (`F`) the camera looks from 30 degrees beside the orbit, so the trail curves around the Earth | Tilt direction from the orbit normal, hand-checked on the equator |
| F034 | Toolbar row fix | When the window is too narrow, the layer toolbar moves to its own row under the title instead of covering the simulated time | Pure fit check with hand-worked widths; phone layout unchanged |
| F035 | Lock view looks down | In the lock view (`L`) the camera aims 30 degrees below the horizon, so more of the Earth passes beneath the ISS | Pitched look-at point, hand-checked on the equator |
| F036 | Speed on the card | Every hover card has its own "Speed" line, also for debris | Period from the catalogue, else from the object's TLE; speed at its current height |
| F037 | Debris picker and colours | Show all debris or one of four clouds (Fengyun 1C, Cosmos 2251, Iridium 33, Cosmos 1408), each with its own colour on the globe and in the menu | Filtered in the browser, no new request; colour per dot, still one draw call |
| F038 | Satellite colours | Starlink soft grey-white, OneWeb cyan, GPS yellow, all others blue, on the globe and in the Satellites menu | Recognised by catalogue name, once per download; the last chosen group always wins |
| F039 | Debris pictures | The hover card shows satellite wreckage instead of a rock, and a tumbling dead satellite for ones that no longer work | Own pixel art from `scripts/make-card-icons.py`; picked by status, radar size and catalogue number |
| F040 | Earth skin | Turn the Earth picture off to see the blue wireframe globe the project started with; always on when the app starts | Second three.js mesh, see-through, switched by visibility |
| F041 | Smooth trail | While time is sped up, the trail is one continuous line that always ends at the ISS | Marker, trail and predicted orbit from one calculation per frame |
| F042 | Smooth follow | `F` glides from the current view to the ISS and keeps following it, instead of jumping | Each frame turns part of the remaining way to the moving ISS, around the Earth's axis |
| F043 | No gray line | The gray line at 180 degrees in the Pacific is gone | The damaged right edge of the Earth picture, repaired with `scripts/fix-earth-seam.py` |
| F044 | New ISS icon | The cartoon ISS has rows of narrow dark and orange solar panels, like the real station | Own SVG drawing, 25% larger on the globe |
| F045 | Debris drops in | Turning on Debris makes the pieces rain in from space, bounce three times and settle in about 3 seconds; choosing another cloud switches in place | Bounce formula per piece, positions changed in place every frame; skipped with reduced motion |
| F046 | Graphics menu | Basic, Atmosphere or Full: a thin glowing atmosphere at the Earth's edge, a soft orange twilight band, and city lights on the night side | Custom GLSL: a shell shader for the glow and `onBeforeCompile` additions to the Earth's material; NASA Black Marble 2016 night picture, loaded only for Full |
| F047 | Smooth motion | At 60x, 600x and 3600x the Sun, Moon, planets, lighting, satellites and debris glide instead of jumping | Sky and Sun updated every frame while sped up; the worker computes keyframes ahead and a vertex shader blends each dot between two of them along its curve |
| F048 | Instant debris and satellites | Turning on Debris or Satellites shows the dots at once, even right after a fresh start | The API downloads all nine CelesTrak groups and the catalogue in the background at start-up and as soon as a copy is 2 hours old, one at a time, within CelesTrak's limits |

</details>

Debris, Satellites, Sky, Altitude and Time zones start off; turn them on in the toolbar. Your choices are remembered, except Earth skin, which is always on at the start.

**Screenshots** (click to enlarge), from the bare wireframe to everything in orbit:

<p>
<a href="docs/images/screenshots/iss-tracker-wireframe-globe.jpg"><img src="docs/images/screenshots/iss-tracker-wireframe-globe.jpg" alt="Earth skin off: a blue wireframe globe with only the ISS beside it" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-earth-skin.jpg"><img src="docs/images/screenshots/iss-tracker-earth-skin.jpg" alt="Earth skin on and Day/night off: an evenly lit Earth showing Africa and Europe, with the ISS, its orange trail and the dashed predicted orbit" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-day-night.jpg"><img src="docs/images/screenshots/iss-tracker-day-night.jpg" alt="Day/night on: the Sun lights Africa while the edges of the globe are darker, with the ISS, its trail and the predicted orbit" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-time-zones.jpg"><img src="docs/images/screenshots/iss-tracker-time-zones.jpg" alt="Time zones on: real time zone borders across the Atlantic, Africa and Europe, each with its UTC offset and local time" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-debris-clouds.jpg"><img src="docs/images/screenshots/iss-tracker-debris-clouds.jpg" alt="Debris on: about 2,700 pieces around the Earth in coral, pink, green and violet, one colour per cloud. A notice says the last known ISS position is shown" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-all-satellites.jpg"><img src="docs/images/screenshots/iss-tracker-all-satellites.jpg" alt="Debris and all active satellites: a dense grey-white Starlink shell, cyan OneWeb further out, and a line of blue geostationary satellites" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-altitude-rings.jpg"><img src="docs/images/screenshots/iss-tracker-altitude-rings.jpg" alt="Altitude on: rings around the Earth at the ISS height of 417 km, at 800 km and at 2,000 km" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-new-iss-icon.jpg"><img src="docs/images/screenshots/iss-tracker-new-iss-icon.jpg" alt="Lock view (L) with the new ISS icon: rows of narrow dark and orange solar panels, the tethered astronaut, and the Earth passing beneath" width="49%"></a>
</p>

**Hover card, camera views and phone:**

<p>
<a href="docs/images/screenshots/iss-tracker-debris-card.jpg"><img src="docs/images/screenshots/iss-tracker-debris-card.jpg" alt="Hover card for a piece of Fengyun 1C debris: a pixel-art broken solar panel, China, launched 10 May 1999, altitude 773 to 880 km, speed 26,700 km/h, orbit details, and its origin in the 2007 anti-satellite test" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-follow-60x.jpg"><img src="docs/images/screenshots/iss-tracker-follow-60x.jpg" alt="Follow view (F) at 60x: the ISS near Antarctica, its orange trail curving around the night side of the Earth with Australia in the middle, and the altitude rings" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-lock-60x.jpg"><img src="docs/images/screenshots/iss-tracker-lock-60x.jpg" alt="Lock view (L) at 60x: riding along behind the ISS over the Arabian Sea, with its trail leading back over Arabia and the Red Sea" width="49%"></a>
<a href="docs/images/screenshots/iss-tracker-phone-60x.jpg"><img src="docs/images/screenshots/iss-tracker-phone-60x.jpg" alt="Phone layout: the ISS over Europe, the speed buttons, and a two-row info panel along the bottom" width="24%"></a>
</p>

## Controls

| Input | Action |
|---|---|
| Drag / scroll | Orbit / zoom |
| Arrow keys or WASD | Orbit |
| `+` / `-` | Zoom |
| `F` | Follow the ISS; the camera glides there from any view |
| `L` | Lock onto the ISS (ride along); drag, `L`, `F` or `R` to leave |
| `P` or the pause button | Pause or resume the Earth's turn |
| `1x` `60x` `600x` `3600x`, `Live` (bottom right) | Speed up time; `Live` returns to real time |
| `R` | Reset the view |
| Toolbar buttons | Show or hide a layer |
| Graphics menu next to Earth skin | Basic, Atmosphere (glow and twilight) or Full (also city lights); shown while Earth skin is on |
| Colour menu next to Debris or Satellites | Choose a debris cloud or satellite group (shown while the layer is on; also works with Enter, arrow keys and `Esc`) |
| Hover a dot (tap on touch screens) | Identify a satellite or debris piece; `Esc` hides the card |

## Tools used

### External APIs

All of them are free and need no API key. Only our API server calls them (see [Architecture and project constraints](#architecture-and-project-constraints)).

| API | What we use from it | Features |
|---|---|---|
| [Where the ISS at?](https://wheretheiss.at/w/developer) `/v1/satellites/25544` | Live latitude, longitude, altitude, speed and visibility (daylight or eclipsed), as JSON over HTTPS | F003 to F006: ISS marker, info panel, stale notice. Rate limit 350 requests per 5 minutes; we poll at most every 5 s. |
| [CelesTrak](https://celestrak.org/) GP data, `CATNR=25544` | The ISS's current orbital elements (TLE text) | F007: orbit trail and predicted orbit; the marker's fallback motion when live data is down |
| CelesTrak GP groups (`visual`, `gps-ops`, `oneweb`, `starlink`, `active`, four debris groups) | TLEs for up to about 15,800 satellites and about 2,700 debris pieces | F014 to F016: Satellites and Debris layers, refreshed at most every 2 hours as CelesTrak [asks](https://celestrak.org/NORAD/documentation/gp-data-formats.php) |
| CelesTrak satellite catalogue (`satcat.csv`) | Object type, owner country, launch date, status, apogee, perigee, inclination, period and radar cross section for 71,000 objects | F017, F020, F026, F036, F039: hover card and debris dot size. Downloaded once a day and stored in SQLite. |
| [Natural Earth](https://www.naturalearthdata.com/) `ne_10m_time_zones` | Time zone borders and UTC offsets, public domain | F027: Time zones layer. Downloaded once by `scripts/prepare-timezones.py` into `apps/web/public/data/time_zones.json`; the app never calls Natural Earth. |
| [Open Notify](http://open-notify.org/) `astros.json` | Names of the people in space and their craft, as JSON over HTTP only | F010: people in space panel. It can lag behind real crew changes. |
| [NASA JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Reference positions of the Moon and planets, fetched once while writing tests | F018: hard-coded expected values in the Sky tests. The app itself does not call it; it computes positions in the browser from JPL's *Approximate Positions of the Planets* and a low-precision lunar formula. |

### Development tools

| Tool | What we used it for |
|---|---|
| **Claude Code** (Opus 5.5) | Wrote the specs, tests and code through the `/create-feature` and `/implement-feature` skills, ran the tests, Docker, git and pushes |
| **Claude Design** | Three UI directions to compare; we picked B, Quiet Glass |
| **VS Code** with WSL | Reading and reviewing files. Opened from the Ubuntu (WSL) terminal with `code .` in the repo folder, so VS Code works directly on the Linux files. |
| **Orca** | One window for the project: terminals, Claude Code sessions, the file tree and parallel workspaces side by side |
| **WSL (Ubuntu)** on Windows | The Linux environment where the code, Node, git and Claude Code run |
| **Docker Desktop** | Runs the `web` (nginx) and `api` (Node) containers with `docker compose` |
| **Headless Chrome** | Claude opened the running app, clicked through it and took screenshots, to check what unit tests cannot see; `scripts/record-readme-gif.py` records the animation at the top frame by frame |
| **Git, GitHub and the GitHub CLI (`gh`)** | Version control, this repository, and pull requests from the terminal |
| **Vercel** | Hosts the frontend; deploys automatically on every push to `main` |
| **Node.js 22, Vite, Vitest, TypeScript** | Runtime, dev server and bundler, test runner, and type checking |

**Orca:** terminals, a Claude Code session and the file tree for this repo, side by side.

![Orca with a terminal, a Claude Code session reporting F019 results, and the project file tree](docs/images/tool-orca.png)

**VS Code** (opened from WSL with `code .`), here showing the `/implement-feature` skill.

![VS Code connected to WSL Ubuntu, with the implement-feature SKILL.md open and the feature specs in the explorer](docs/images/tool-vscode.png)

## Architecture and project constraints

### How a request flows

```
                      Docker Compose
                 ┌──────────────────────────────────────────────────────────────┐
browser ──HTTP──>│ web: nginx :8081 ──/api/──> api: Express (Node 22) :8000     │──HTTPS/HTTP──> wheretheiss.at
 (three.js app)  │  serves the built app,      fetches, caches (memory + SQLite)│               CelesTrak
                 │  texture, font, icons                                        │               Open Notify
                 └──────────────────────────────────────────────────────────────┘
```

1. **The browser** loads the page, scripts, Earth texture, font, icons and, the first time the Time zones layer is turned on, the time zone borders (`/data/time_zones.json`) from nginx, then calls only `/api/...` on the same address, for example `/api/iss` every 5 seconds.
2. **nginx** serves those files and passes anything under `/api/` to the API container. The API port is not published, so it can only be reached through nginx.
3. **The Express API** is the only part that talks to the outside world. It fetches, caches and returns the data, marked `stale` if the outside service is down, or HTTP 503 if it has nothing stored.

**Exceptions:**
- **Computed in the browser, no network:** the Sun, Moon and planets, day/night, the satellite and debris dot positions, and the ISS while time is sped up. The dots and the sped-up ISS are computed from orbit data the browser already got from our API. The time zone borders are a static file prepared once from Natural Earth, so no outside service is called for them either.
- **Local development:** with `npm run dev`, Vite's dev server takes nginx's place and forwards `/api` to the API on port 8000.
- **Vercel:** only the frontend is deployed, so `/api/...` gets no answer there and the app shows its "unavailable" notice. It still never calls the outside services itself.

### Live data: what is polled, and how

The browser asks only our own server; the Express API fetches from the outside services, as shown above. The API keeps a cached copy of each source and fetches again only when the copy is older than its limit and someone asks for it, so many open tabs still cause at most one upstream call per period.

| Data | Upstream API | Protocol and format | Browser asks our API | API refreshes upstream | API key | Cost and terms |
|---|---|---|---|---|---|---|
| ISS position, altitude, speed, sunlight | [wheretheiss.at](https://wheretheiss.at/w/developer) `/v1/satellites/25544` | HTTPS, JSON | Every 5 s | At most every 5 s (15 s timeout, one retry) | None | Free; rate limit 350 requests per 5 minutes, we use at most 60 |
| ISS orbital elements (TLE) | [CelesTrak](https://celestrak.org/) GP, `CATNR=25544` | HTTPS, TLE text | Every 30 min | At most every 2 h | None | Free; CelesTrak asks for each data set to be downloaded no more than once every 2 hours |
| Satellite and debris orbits | CelesTrak GP groups | HTTPS, TLE text | When a layer is turned on, then every 2 h | In the background at start-up and as soon as a copy is 2 h old (checked every 5 min), at most every 2 h per group, stored in SQLite | None | Free; same 2-hour guidance |
| Satellite catalogue (owner, type, launch, period, radar size) | CelesTrak `satcat.csv` | HTTPS, CSV (about 7 MB) | With the groups above | At most once a day, stored in SQLite | None | Free |
| People in space | [Open Notify](http://open-notify.org/) `astros.json` | HTTP only, JSON | Every hour | At most every hour | None | Free; HTTP only, which is why it must go through our server (a browser on HTTPS would block it) |
| Sun, Moon, planets | None (computed in the browser) | Not applicable | Not applicable | Not applicable | None | Free |
| Time zone borders | None at run time; [Natural Earth](https://www.naturalearthdata.com/) prepared once into a static file | Static JSON from our own site (953 KB) | Once, the first time the layer is turned on | Not applicable | None | Public domain |

No API keys are needed anywhere. If one is added later, it goes in `.env` (git-ignored), is read only by `services/api`, and never reaches the browser.

### Project constraints

These rules come from the course brief ([`ai_docs/cookbook.md`](ai_docs/cookbook.md)) and [`CLAUDE.md`](CLAUDE.md). Claude follows them on every change.

**Architecture**
- The browser never calls a third-party API; every outside call goes through `services/api`. This avoids mixed-content and CORS problems and lets all viewers share one cache.
- Secrets live only in `.env` (git-ignored; template `.env.example`) and are read only by `services/api`. They never go into `apps/web` or a `VITE_*` variable, because anything there is shipped to the browser. No API key is needed today.
- Respect the outside services' limits: wheretheiss.at allows 350 requests per 5 minutes; CelesTrak asks for each data set at most once every 2 hours.

**Stack**
- Frontend: Vite and strict TypeScript with three.js, and no UI framework (plain HTML and CSS for panels).
- Backend: Node 22 and Express 5 in TypeScript, run directly by Node with no build step.
- No new dependencies without asking first. Runtime dependencies are only `three` and `satellite.js` (web) and `express` (API); SQLite is built into Node, and the Inter font is self-hosted.
- Runs with one command, `docker compose up --build`. The images run the typecheck and all tests, so a red test stops the build.

**3D conventions**
- One coordinate rule, pinned by tests: `x = r cos(lat) cos(lon)`, `y = r sin(lat)`, `z = -r cos(lat) sin(lon)`. Latitude 0, longitude 0 is on +X and the North Pole on +Y.
- The Earth never rotates in the scene; day and night come from moving the Sun. The texture is aligned to the formula, never the other way round.
- The slow turn you see is the camera circling the Earth once per sidereal day (F028), not the Earth spinning. Anything that shows a moment in time (Sun, Sky, satellites, the sped-up ISS, time zones) reads one app clock (`apps/web/src/simClock.ts`), so speeding up time keeps them all in step.

**Way of working**
- Spec before code (`/create-feature`), then test-driven development (`/implement-feature`): failing test first, then code, then the full suite green.
- Tests use hard-coded expected values, never values computed with the same formula as the code.
- Evidence, not claims: test and typecheck output before anything is called done.
- Stay in scope: extras become open questions, not code.
- Feature branches: every change is made and committed on its own branch (`feat/F020-debris-size`, `docs/readme-update`, ...), never directly on `main`. (The cookbook asks for a Claude Code hook that refuses file edits on `main`; it is not set up yet, so the rule is kept by habit.) The rule was waived once, for the 2pm deadline (see [Ship through feature branches](#6-ship-through-feature-branches)).

**Scope**
- Out of scope: user accounts, user databases, native mobile apps. The SQLite file is only a cache of public CelesTrak data, not a user database; adding it was a deliberate decision.

[Back to top](#iss-tracker)

## Decisions and trade-offs

Some choices were not obvious. Here is what we picked, why, and what it costs.

### Caching satellite and debris data in SQLite

The Debris and Satellites layers need orbital data for up to about 15,800 objects, plus a 7 MB catalogue with owner, type and launch date for 71,000 objects. The API downloads these from CelesTrak and stores them in a SQLite file on a Docker volume (`sat-data`), using Node's built-in `node:sqlite`.

**Why SQLite:**
- **It respects CelesTrak's rules.** CelesTrak asks that each data set be downloaded at most once every 2 hours. Kept only in memory, the data would be lost on every restart and downloaded again too soon.
- **Restarts are instant.** After `docker compose restart api`, the debris layer loaded from the stored copy in about 50 ms instead of a multi-second download.
- **Joining is easy.** One SQL query matches each object's orbit with its catalogue entry (operator, country, launch date), which the hover card needs.
- **No new dependency and no extra container.** SQLite is built into Node 22, so there is no database server to run.

**Drawbacks:**
- `node:sqlite` is still marked experimental in Node 22. It works, but Node prints a warning at start-up.
- One SQLite file suits one API container. Running several API copies behind a load balancer would need a shared database such as Postgres.
- The API refreshes in the background (F048): at start-up and as soon as a stored copy is 2 hours old, it downloads all nine groups one after another, about 10 MB every 2 hours while it runs, even if nobody turns the layers on. A request only waits if it arrives in the few minutes between a copy expiring and the next check, or before the very first download has finished. If CelesTrak is down, the stored copy is served and marked `stale`.
- The data lives on a Docker volume, so it does not exist on Vercel. Debris and Satellites only work in the Docker version.

**Alternatives we did not choose:**
- **Memory only:** simplest, but loses the data on restart and breaks the 2-hour rule.
- **Postgres or Redis:** another container and dependency, more than a few megabytes of data needs.
- **Browser storage (IndexedDB):** the browser would have to call CelesTrak directly, which the project rules forbid. Every visitor would also download the data separately instead of sharing one cached copy.

### How often we refresh data

| Data | How often | Why |
|---|---|---|
| ISS position | Browser every 5 s; API at most every 5 s | Fresh enough that the marker never jumps far. Well inside wheretheiss.at's limit of 350 requests per 5 minutes. The marker glides between readings so the motion looks continuous. |
| ISS orbit (TLE) | API at most every 2 h; browser every 30 min | TLEs change only a few times a day, and CelesTrak asks for at most one download every 2 hours. |
| Satellite and debris orbits | At most every 2 h per group, in the background (F048) | Same CelesTrak guidance. Downloading ahead means turning a layer on never waits for CelesTrak. |
| Satellite catalogue | Once a day | Owner, type and launch date rarely change, and the file is large. |
| People in space | Every hour | Crews change every few months, so an hour is plenty. |
| Dot positions on screen | Worked out once a second in a Web Worker (up to 10 times a second while time is sped up), and blended on the graphics card every frame (F047) | Recalculating 15,800 orbits for every frame (60 times a second) would make the page stutter. Instead the worker works out positions a little ahead (keyframes), and a vertex shader moves each dot between two of them along its curved path, so the dots glide even at 3600x. |
| Sun, Moon and planets | Every minute; every frame while time is sped up (F047) | They move slowly across the sky, but at 3600x a minute of real time is two and a half days. There are only a few of them, so every frame costs little. |
| ISS while time is sped up | Every frame for the marker, trail and predicted orbit, once a second for the info panel; all from its TLE | Live readings only exist for now, so everything follows the orbit prediction at the simulated time. The marker and both lines share one calculation per frame, so the trail never lags behind. |
| Time zone labels | Once a minute (app clock) | They show hours and minutes. |

**When live ISS data fails:** the marker keeps moving along the orbit predicted from the TLE, and a notice says the data is out of date. wheretheiss.at is often slow (6 to 10 s per answer), so this happens more than you might expect.

### Exaggerating altitudes

At true scale the ISS orbits only about 420 km up, which is 7% of the Earth's radius. On screen it would sit almost on the surface, and the debris and satellites would form one thin shell. We stretch altitudes with one shared rule (`apps/web/src/orbit/displayRadius.ts`) that every object uses, including the ISS:
- **Up to 2,000 km, heights are stretched 5 times.** That covers the ISS, Starlink, OneWeb and almost all the debris.
- **Above 2,000 km, heights are compressed** on a logarithmic curve, so GPS and geostationary satellites stay on screen.

| Object | Altitude | Shown at (Earth radius = 1) | True scale | 5x all the way |
|---|---|---|---|---|
| ISS | 418 km | 1.33 | 1.07 | 1.33 |
| Fengyun-1C debris cloud | about 850 km | 1.67 | 1.13 | 1.67 |
| Top of the 5x zone | 2,000 km | 2.57 | 1.31 | 2.57 |
| GPS | 20,200 km | 6.50 | 4.17 | 16.85 (off screen) |
| Geostationary | 35,786 km | 7.47 | 6.62 | 29.09 (off screen) |

**Advantages:**
- The ISS clearly floats above the Earth, and layers at different heights are visibly apart.
- The real order is always kept: the ISS really is below the Fengyun-1C debris cloud, and GPS really is below geostationary.
- Because every object uses the same rule, the ISS and the debris and satellites around it stay correct relative to each other. The rule is pinned by tests.

**Drawbacks:**
- Distances are not to scale, so the debris shell looks thicker and the orbits look wider than they are.
- Above 2,000 km heights are compressed, so GPS looks closer to geostationary orbit than it really is.
- The altitude shown in the info panel is the real one (about 420 km), not the stretched one used for drawing.

The latitude and longitude of every object are always true; only the height is stretched. The Sun, Moon and planets follow the same idea: their directions are real, but their distances and sizes are not.

### Other decisions

| Decision | Why | Trade-off |
|---|---|---|
| Node/Express instead of the brief's Python/FastAPI | One language (TypeScript) and one test runner (Vitest) everywhere; the existing setup carried over | Departs from the course brief |
| A server in between instead of the browser calling APIs | No mixed-content or CORS problems (Open Notify is HTTP only), one cache shared by all viewers, and any future keys stay on the server | One more service to run, and Vercel alone cannot host it |
| Debris, Satellites, Sky, Altitude and Time zones off by default | Keeps the first view fast and uncluttered, especially on phones | Users have to discover the toolbar buttons |
| "Visible by eye" as the default satellite group (155 objects) | Starlink makes up most of the 15,800 active satellites; "All active" is mostly Starlink and the heaviest to draw | You have to pick other groups yourself |
| Debris clouds filtered in the browser | All four clouds arrive in one download, so switching is instant and makes no new request | Showing one small cloud still downloads all of them |
| Starlink in soft grey-white | It is most of the dots, so a strong colour would drown out the rest; pure white was too bright | Less eye-catching on its own |
| Debris bounces in only when the layer is turned on | A good entrance, but tiring if it played on every menu change | No hover cards for debris during those 3 seconds |
| Operator names from a small lookup table | The catalogue gives only the country (e.g. US), not the company (SpaceX) | Covers the big constellations; other objects show only their country |
| Satellite purpose from name rules, not the UCS Satellite Database | UCS is a spreadsheet download, not an API, its updates are paused (last release May 2023), and no clear reuse licence was found | Purpose shows only for well-known names (Starlink, GPS, NOAA, ...) |
| One app clock instead of reading the real time everywhere | Lets time run at 60x, 600x or 3600x with the Sun, Sky, satellites, ISS and time zones all in step | While not live, the ISS comes from its orbit prediction (TLE), not live readings |
| The view turns once per sidereal day instead of a fast showcase spin | Matches the real Earth; speeding up time makes the turn visible | At real speed the globe looks still; `P` pauses the turn |
| Thinned time zone borders (points at least 0.05 degrees apart) | The full Natural Earth file is 3.5 MB; detail below about 5 km is invisible on the globe | Borders are slightly less exact up close |
| Feature branches merged into `main` through pull requests | Keeps `main` clean and every change on its own branch, with a page on GitHub that records what changed; Vercel builds a preview of each pull request | Only one person reviews, and the tests run in Docker on the developer's machine, not on GitHub (CI is not built yet). Before F046, branches were fast-forwarded into `main` without pull requests, and for the 2pm deadline we briefly pushed straight to `main`. |
| Our own ISS icon as the favicon instead of the NASA logo | NASA restricts its logo to official use, and the site is public | None |

[Back to top](#iss-tracker)

## Credits

- Course: built during the *Agentic Coding: Moderne App-Entwicklung mit KI-Tools* course by **Bert Gollnick** ([Gollnick Data Solutions](https://www.gollnickdata.de/bildungsurlaub-agentic-coding)). Course material: [GollnickDataSolutions/AgenticCoding_Material](https://github.com/GollnickDataSolutions/AgenticCoding_Material). The cookbook in `ai_docs/cookbook.md` is adapted from the course brief.
- Earth texture: NASA Goddard Space Flight Center, *Blue Marble: Land Surface, Shallow Water, and Shaded Topography* ([NASA Visible Earth](https://visibleearth.nasa.gov/images/57752)), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg). Public domain. The last 8 of its 3,840 pixel columns were repaired with `scripts/fix-earth-seam.py` (F043).
- City lights: NASA Earth Observatory, *Earth at Night (Black Marble) 2016*, Suomi NPP VIIRS data ([NASA Visible Earth](https://visibleearth.nasa.gov/images/144898/earth-at-night-black-marble-2016-color-maps)), file `BlackMarble_2016_01deg.jpg`, unchanged. NASA images are generally not subject to copyright in the United States ([NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)).
- Font: [Inter](https://rsms.me/inter/) 4.1 by Rasmus Andersson and The Inter Project Authors, under the SIL Open Font License 1.1 (`apps/web/public/fonts/OFL.txt`).
- ISS and astronaut icons, and the pixel-art pictures on the hover card: satellite, dead satellite, rocket stage, wreckage and rock (drawn by `scripts/make-card-icons.py`): made for this project.
- Time zone borders: [Natural Earth](https://www.naturalearthdata.com/) `ne_10m_time_zones`, public domain (credit is not required). Prepared for the app by `scripts/prepare-timezones.py`.

This project is not affiliated with or endorsed by NASA.

See `CLAUDE.md` and `ai_docs/cookbook.md` for the workflow and conventions.

## References

- Scrum.org, [What is a Sprint in Scrum?](https://www.scrum.org/resources/what-is-a-sprint-in-scrum): the sprint, sprint planning, daily scrum, review and retrospective that the workflow diagram follows.

[Back to top](#iss-tracker)
