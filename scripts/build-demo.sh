#!/usr/bin/env bash
# Builds the app in demo mode under /demo and places it in site/demo (used by the marketing site's build).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf out site/demo
DEMO_BASE=/demo NEXT_PUBLIC_DEMO=1 npx next build
mv out site/demo
echo "demo build -> site/demo"
