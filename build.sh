#!/usr/bin/env bash
# Assemble the loadable extension into ./dist/idkwhen/ — only what Chrome needs,
# so the folder you point "Load unpacked" at stays clean.
set -e

cd "$(dirname "$0")"

DIST="dist/idkwhen"

rm -rf dist
mkdir -p "$DIST/js" "$DIST/icons"

cp manifest.json background.js index.html styles.css "$DIST/"
cp js/*.js "$DIST/js/"
cp icons/*.png "$DIST/icons/"

# ---- verify -----------------------------------------------------------------
fail=0

# every path the manifest names must have come along
for path in $(node -e '
  const m = require("./manifest.json");
  const out = [m.background.service_worker, m.side_panel.default_path];
  for (const size of Object.keys(m.icons || {})) out.push(m.icons[size]);
  console.log(out.join("\n"));
'); do
  if [ ! -f "$DIST/$path" ]; then
    echo "missing: $path (named in manifest.json)"
    fail=1
  fi
done

# every script the page loads by src must exist
for src in $(grep -o 'src="[^"]*"' "$DIST/index.html" | sed 's/src="//;s/"//'); do
  if [ ! -f "$DIST/$src" ]; then
    echo "missing: $src (loaded by index.html)"
    fail=1
  fi
done

# MV3's script-src 'self' refuses inline scripts outright. The upstream web app
# ships one (the service worker registration); if it ever creeps back in, the
# panel silently loses that code and logs a CSP violation instead.
if grep -q '<script>' "$DIST/index.html"; then
  echo "index.html contains an inline <script> — MV3 will refuse to run it"
  fail=1
fi
if grep -q 'rel="manifest"' "$DIST/index.html"; then
  echo "index.html still links a PWA manifest; MV3 reserves manifest.json"
  fail=1
fi
if [ -f "$DIST/sw.js" ]; then
  echo "sw.js must not ship: Chrome would try to run it as an extension worker"
  fail=1
fi

for file in "$DIST"/*.js "$DIST"/js/*.js; do
  node --check "$file" || fail=1
done

if [ "$fail" != 0 ]; then
  echo
  echo "build failed the checks above"
  exit 1
fi

echo "Build ready at ./$DIST/ ($(du -sh "$DIST" | cut -f1), $(find "$DIST" -type f | wc -l | tr -d ' ') files)"
