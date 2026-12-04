#!/usr/bin/env bash
# Stop and remove the app's containers. Pass -v to also remove volumes.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down "$@"
