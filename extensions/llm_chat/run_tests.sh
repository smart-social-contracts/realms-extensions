#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/frontend-rt"
npm ci --ignore-scripts --no-audit --no-fund --silent
# The build first: the unit tests do not compile the component, and one of them reads the bundle it makes. No build is
# committed (frontend-rt/dist is ignored), so a publish ships what was built from these sources.
npm run build
npm test
