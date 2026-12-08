#!/usr/bin/env bash
# Builds the app in demo mode under /demo and places it in site/demo (used by the marketing site's build).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf .next-demo site/demo # never touches ./out (the normal build)
DEMO_BASE=/demo NEXT_PUBLIC_DEMO=1 npx next build
mv .next-demo site/demo
echo "demo build -> site/demo"
