#!/usr/bin/env bash
# Build, zip, and optionally publish a GitHub release.
#   ./release.sh            -> just makes idkwhen-sidepanel.zip
#   ./release.sh v1.0.0     -> also publishes it as release v1.0.0
set -e

cd "$(dirname "$0")"

bash build.sh

rm -f idkwhen-sidepanel.zip
zip -qr idkwhen-sidepanel.zip dist/idkwhen/

echo "Created idkwhen-sidepanel.zip ($(du -h idkwhen-sidepanel.zip | cut -f1))"

if [ -n "$1" ]; then
  gh release create "$1" idkwhen-sidepanel.zip \
    --title "$1" \
    --notes "Release $1"
  echo "Published release $1"
fi
