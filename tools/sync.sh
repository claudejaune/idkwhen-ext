#!/usr/bin/env bash
# Re-copy the app from the upstream idkwhen checkout.
#
# The web app is considered feature complete, so this exists for the case where
# that turns out to be wrong. Upstream lives at ../idkwhen by default:
#
#   ./tools/sync.sh                       # from ../idkwhen
#   ./tools/sync.sh /path/to/idkwhen      # from somewhere else
#
# index.html is *derived*, not hand-edited: the PWA bits are stripped here so
# the same file works as an MV3 page. Re-run this after any upstream change and
# commit the result.
set -e

cd "$(dirname "$0")/.."

SRC="${1:-../idkwhen}"
if [ ! -f "$SRC/index.html" ]; then
  echo "no idkwhen checkout at $SRC"
  exit 1
fi

cp "$SRC"/js/*.js js/
cp "$SRC/styles.css" .
cp "$SRC/LICENSE" LICENSE
# The footer's GitHub mark is a shared asset, not a generated app icon.
cp "$SRC/icons/github-mark.png" icons/

node - "$SRC" <<'NODE'
const fs = require("fs");
const path = require("path");
const src = process.argv[2];

const upstream = fs.readFileSync(path.join(src, "index.html"), "utf8");
let html = upstream;

// MV3 reserves manifest.json and forbids inline scripts, so the PWA wiring
// cannot come across. Everything else is verbatim.
html = html.replace(/^[ \t]*<link rel="(?:(?:apple-touch-)?manifest|apple-touch-icon)".*>[\r\n]*/gm, "");

// Drop <script> blocks that have no src attribute, keeping the ones that do.
// A regex over the whole document is too greedy here: the first <!-- comment
// will happily swallow every script tag on its way to the inline block.
function stripInlineScripts(text) {
  let out = "", rest = text;
  for (;;) {
    const open = rest.indexOf("<script");
    if (open === -1) return out + rest;
    const tagEnd = rest.indexOf(">", open);
    const close = rest.indexOf("</script>", tagEnd);
    if (tagEnd === -1 || close === -1) return out + rest;
    const end = close + "</script>".length;
    const keep = /\bsrc\s*=/.test(rest.slice(open, tagEnd));
    out += rest.slice(0, keep ? end : open);
    rest = keep ? rest.slice(end) : rest.slice(end).replace(/^[ \t]*\r?\n/, "");
  }
}
html = stripInlineScripts(html);

// Comments about the removed machinery, matched one comment at a time.
html = html.replace(/<!--[\s\S]*?-->/g, (c) => (/service worker|PWA/i.test(c) ? "" : c));

// Cosmetic, and silently skipped if upstream rewords it: the markup no longer
// opens from disk, it is the extension's panel page.
html = html.replace(
  "bundler: this file opens straight from disk.",
  "bundler, and no inline scripts — MV3 would refuse them.",
);
html = html.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");

// Refuse to produce something quietly broken.
const loaded = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
if (/<script>/.test(html)) {
  console.error("sync: an inline <script> survived the strip");
  process.exit(1);
}
if (loaded.length < 5) {
  console.error(`sync: only ${loaded.length} script tags left — upstream index.html changed shape, check by hand`);
  process.exit(1);
}
for (const one of loaded) {
  if (!fs.existsSync(path.join(src, one))) {
    console.error(`sync: index.html loads ${one}, which upstream does not have`);
    process.exit(1);
  }
}

const note =
  "  <!-- Derived from upstream index.html by tools/sync.sh: the PWA manifest\n" +
  "       link and the inline service-worker registration are removed, because\n" +
  "       MV3 reserves manifest.json and refuses inline scripts. Do not hand-edit. -->\n";
html = html.replace(/(\s*<\/body>)/, (match) => "\n" + note + match.trimStart());

fs.writeFileSync("index.html", html);
console.log(`wrote index.html: ${loaded.length} scripts, ${upstream.length - html.length} bytes of PWA wiring dropped`);
NODE

if [ -d "$SRC/.git" ]; then
  commit=$(git -C "$SRC" rev-parse HEAD)
  echo "upstream commit: $commit"
  sed -i "s/^| Upstream commit | .*/| Upstream commit | \`$commit\` |/" vendor/NOTICE.md
fi

echo "Synced from $SRC. Run ./build.sh and node tests/extension_smoke.js to confirm."
