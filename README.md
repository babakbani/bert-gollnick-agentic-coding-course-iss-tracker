# ISS Tracker

A 3D ISS tracker in the browser: a three.js globe (`apps/web`) fed by a small Node/Express API (`services/api`) that fetches and caches live ISS data.

## Run with Docker

```bash
./scripts/up.sh      # docker compose up --build -d  ->  http://localhost:8080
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

See `CLAUDE.md` and `ai_docs/cookbook.md` for the workflow and conventions.
