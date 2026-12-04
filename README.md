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

| | Feature | What you get |
|---|---|---|
| F001 | Globe | NASA Blue Marble Earth, starfield, lighting; resizes with the window |
| F002 | Coordinates | Tested lat/lon/altitude to 3D conversion that everything else uses |
| F003 | ISS API | `/api/iss` with a 5 s cache; serves the last good value marked stale if the upstream is down |
| F004 | Live ISS marker | Updated every 5 s and glides smoothly in between |
| F005 | Info panel | Latitude, longitude, altitude, speed, sunlight and last-updated time |
| F006 | Resilience notice | A notice when live data is stale or unavailable; the marker keeps moving on its predicted orbit |
| F007 | Orbit paths | Trail of recent positions and the predicted next orbit (satellite.js) |
| F008 | Camera controls | Mouse and keyboard orbit, zoom, follow the ISS, reset |
| F009 | Day/night | The real Sun lights the Earth, with a night side |
| F010 | People in space | Collapsible panel listing who is in space, grouped by craft |
| F011 | Layer toggles | Toolbar buttons to show or hide each layer; choices are remembered |
| F012 | Quiet Glass UI | Frosted-glass panels, amber accent, Inter font |
| F013 | Spacewalk | A cartoon astronaut tethered to the ISS |
| F014 | Satellite data | `/api/satellites`: CelesTrak orbits and catalogue cached in SQLite |
| F015 | Debris | About 2,700 debris pieces from four major break-ups, at their true relative altitudes |
| F016 | Satellites | Pick a group: Brightest, GPS, OneWeb, Starlink or All active (about 15,800) |
| F017 | Hover card | Hover over a dot for its name, operator (e.g. SpaceX), country, status, launch date and orbit |
| F018 | Sky | Sun, Moon and planets in their real directions right now |
| F019 | Mobile mode | Compact layout on phones; heavy layers start off there |

Debris, Satellites and Sky start off; turn them on in the toolbar.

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

## Credits

- Earth texture: NASA Goddard Space Flight Center, *Blue Marble: Land Surface, Shallow Water, and Shaded Topography* ([NASA Visible Earth](https://visibleearth.nasa.gov/images/57752)), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg). Public domain.
- Font: [Inter](https://rsms.me/inter/) 4.1 by Rasmus Andersson and The Inter Project Authors, under the SIL Open Font License 1.1 (`apps/web/public/fonts/OFL.txt`).
- ISS and astronaut icons: made for this project.

This project is not affiliated with or endorsed by NASA.

See `CLAUDE.md` and `ai_docs/cookbook.md` for the workflow and conventions.
