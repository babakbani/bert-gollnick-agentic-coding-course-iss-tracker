#!/usr/bin/env bash
# Run the unit tests inside Docker (same Node version as production).
set -euo pipefail
cd "$(dirname "$0")/.."
docker build --target test --progress plain -t iss-tracker:test .
