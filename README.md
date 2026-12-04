# ISS Tracker

![ISS Tracker: the International Space Station over a 3D Blue Marble Earth, with layer toggles along the top and live position, altitude and speed along the bottom](docs/images/iss-tracker-screenshot.png)

A 3D ISS tracker in the browser: a three.js globe (`apps/web`) fed by a small Node/Express API (`services/api`) that fetches and caches live ISS data.

## Run with Docker

```bash
./scripts/up.sh      # docker compose up --build -d  ->  http://localhost:8081
./scripts/down.sh    # docker compose down
```

Each image runs its typecheck and unit tests during the build, so a failing test stops the build.

## Develop locally

```bash
(cd services/api && npm install && npm run dev)   # API on :8000
(cd apps/web && npm install && npm run dev)       # http://localhost:5173, proxies /api to :8000
./scripts/test.sh                                 # typecheck + tests for both apps
```

## Data sources

- [Where the ISS at?](https://wheretheiss.at/w/developer): live position (rate limit 350 requests per 5 minutes)
- [CelesTrak](https://celestrak.org/): TLE orbital elements for NORAD 25544
- [Open Notify](http://open-notify.org/): people in space

## Credits

- Earth texture: NASA Goddard Space Flight Center, *Blue Marble: Land Surface, Shallow Water, and Shaded Topography* ([NASA Visible Earth](https://visibleearth.nasa.gov/images/57752)), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans_12000.jpg). Public domain. Stored at 3840 x 1920 in `apps/web/public/textures/earth_blue_marble.jpg`.
- Font: [Inter](https://rsms.me/inter/) 4.1 by Rasmus Andersson and The Inter Project Authors, self-hosted in `apps/web/public/fonts/` under the SIL Open Font License 1.1 (`apps/web/public/fonts/OFL.txt`).

See `CLAUDE.md` and `ai_docs/cookbook.md` for the workflow and conventions.
