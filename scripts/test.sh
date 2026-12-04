#!/usr/bin/env bash
# Typecheck and unit-test both apps. Default: locally with npm. Pass --docker to run inside the images.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${1:-}" == "--docker" ]]; then
  docker build --target test -t iss-tracker-web:test apps/web
  docker build --target test -t iss-tracker-api:test services/api
  exit 0
fi
for dir in apps/web services/api; do
  echo "== $dir"
  (cd "$dir" && npm run --silent typecheck && npm test --silent)
done
