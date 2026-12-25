#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/frontend-rt"
npm ci --ignore-scripts --no-audit --no-fund --silent
npm test
# The tests run the sources: the build makes the bundle that is published.
npm run build
