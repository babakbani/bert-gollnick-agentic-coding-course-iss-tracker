#!/usr/bin/env bash
# Build (runs the unit tests inside the image) and start the app in the background.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build -d "$@"
echo "ISS tracker running at http://localhost:3000  (logs: docker compose logs -f, stop: ./scripts/down.sh)"
