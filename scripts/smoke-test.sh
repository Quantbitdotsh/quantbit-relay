#!/usr/bin/env bash
set -euo pipefail

url="${1:?usage: scripts/smoke-test.sh <relay-url>}"
cd "$(dirname "$0")"

if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund >/dev/null
else
  npm install --no-audit --no-fund >/dev/null
fi

node smoke-test.mjs "$url"
