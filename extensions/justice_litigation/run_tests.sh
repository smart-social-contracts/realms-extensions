#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
cd frontend-rt && npm ci --ignore-scripts --no-audit --no-fund --silent && npm test
