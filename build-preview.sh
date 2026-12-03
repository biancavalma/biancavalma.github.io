#!/bin/sh
# Builds the test version at /preview/ (biancavalma.github.io/preview/). Same database as the real app.
# Changes go here first; build.sh then puts them in the real app.
set -e
cd "$(dirname "$0")/app"
npm ci
# same database settings as the real app
OLDPWD_APP=$(pwd); cp .env.production .env.preview.local
trap 'rm -f "$OLDPWD_APP/.env.preview.local"' EXIT
npx vite build --mode preview
cd ..
rm -rf preview/assets; mkdir -p preview/assets
cp -r app/dist/. preview/
rm -rf app/dist
