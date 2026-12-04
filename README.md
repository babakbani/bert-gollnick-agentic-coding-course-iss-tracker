# ISS Tracker

A 3D ISS tracker in the browser: three.js + Vite on the front, a small Node/Express server behind it.

## Run with Docker

```bash
./scripts/up.sh      # docker compose up --build -d  -> http://localhost:3000
./scripts/down.sh    # docker compose down
./scripts/test.sh    # unit tests inside Docker
```

The image build runs the unit tests first, so a failing test stops the build.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest
```

See `CLAUDE.md` for the workflow (`/create-feature`, `/implement-feature`, `/council`) and conventions.
