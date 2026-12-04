#!/usr/bin/env bash
# Build both images (each runs its typecheck and unit tests) and start the app in the background.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build -d "$@"
echo "ISS tracker running at http://localhost:${WEB_PORT:-8081}  (logs: docker compose logs -f, stop: ./scripts/down.sh)"
