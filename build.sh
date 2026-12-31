#!/bin/sh
# Rebuilds the web app and puts it at the top of the repository, where GitHub Pages serves it.
set -e
cd "$(dirname "$0")/app"
npm ci
node night.mjs   # the night look is made from style.css
npx vite build
cd ..
mkdir -p assets  # old files stay, so a page cached a moment earlier still finds its styles
cp -r app/dist/. .
rm -rf app/dist
