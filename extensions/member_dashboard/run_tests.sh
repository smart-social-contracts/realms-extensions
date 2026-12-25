#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT/frontend-rt"
npm ci --ignore-scripts --no-audit --no-fund --silent
npm test
