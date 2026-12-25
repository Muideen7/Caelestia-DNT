#!/usr/bin/env bash
set -euo pipefail

# Build a clean Chrome Web Store submission ZIP containing only runtime extension files.
# Excludes Python/shell host scripts, screenshots, docs, git history, and caches.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="${ROOT_DIR}/dist"
VERSION="$(python3 -c "import json; print(json.load(open('${ROOT_DIR}/manifest.json'))['version'])")"
OUT_ZIP="${DIST_DIR}/caelestia-dnt-v${VERSION}-cws.zip"

mkdir -p "${DIST_DIR}"
rm -f "${OUT_ZIP}"

cd "${ROOT_DIR}"

zip -r "${OUT_ZIP}" \
  manifest.json \
  background.js \
  content.js \
  preload.js \
  clock-init.js \
  newtab.html \
  newtab.css \
  newtab.js \
  options.html \
  options.css \
  options.js \
  theme-engine.js \
  quotes-collection.js \
  fonts.css \
  fonts \
  icons \
  caelestia-theme.json \
  wallpaper.jpg \
  LICENSE \
  -x "*/__pycache__/*" "*.pyc" "*/.DS_Store"

echo "Created CWS package: ${OUT_ZIP}"
ls -lh "${OUT_ZIP}"
