#!/usr/bin/env bash
# Build both images (each runs its typecheck and unit tests) and start the app in the background.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build -d "$@"
echo "ISS tracker running at http://localhost:8080  (logs: docker compose logs -f, stop: ./scripts/down.sh)"
