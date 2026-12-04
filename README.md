# idkwhen — side panel edition

The [idkwhen](https://github.com/claudejaune/idkwhen) Retro '82 world clock,
running in your browser's **side panel** instead of a tab.

Same clock, same look, same everything — no network, no account, no build
toolchain. Click the toolbar icon and the clock slides in beside whatever you
were doing.

```
┌──────────────────────────────┐
│ ◆ idkwhen    Fri Dec 4 21:19 │
├──────────────────────────────┤
│   It's 9:49 PM here in Quito │
│      World  🌍  Clock        │
├──────────────────────────────┤
│  Quito        9:49 PM        │
│  Fri Dec 4    GMT-5          │
│  ────────────────●────────── │  ← real daylight band
│  Bangkok       11:49 AM      │
│  Fri Dec 4    GMT+7          │
│  ──────●──────────────────── │
│  ...                         │
│  [ +  Add a city ]           │
└──────────────────────────────┘
```

## Build and install

```
./build.sh                       # assembles ./dist/idkwhen/
```

Then:

1. Open `chrome://extensions` (in Brave: `brave://extensions`).
2. Turn on **Developer mode** (top right).
3. **Load unpacked** → select the **`dist/idkwhen`** folder.
4. Pin the icon. Clicking it toggles the side panel.

Load `dist/idkwhen`, not the repository root — the build folder is the trimmed,
verified artifact, and `build.sh` refuses to finish if anything it references is
missing.

Needs Chromium 114 or newer, which is when the side panel API landed.

## Using it

Everything from the web app carries over.

| Key | Action |
| --- | --- |
| `Space` | globe mode (hold `Shift` for the slow spin) |
| `+` / `a` | add a city |
| `j` | jump to a city by name (in globe mode) |
| `r` | refresh |
| `Esc` | back a layer |
| `↑ ↓ ↵` | pick a search result |

Click a time to flip 12/24, click the offset to flip home/UTC, drag a row to
reorder it, drag a daylight strip to scrub every clock to that hour. Hover a row
for a greeting in that city's language.

## Why a separate repo

The web app is feature complete, so this repo **vendors a copy** of it rather
than sharing code. There is no build-time dependency on the other checkout, no
submodule, and no chance that a change to the Pages site breaks the extension.
`vendor/NOTICE.md` records the exact upstream commit and what was changed.

If upstream ever does move, `./tools/sync.sh` re-copies and re-strips in one
step.

## What the extension actually adds

Not much, which was the point — the app was already panel-shaped.

- `manifest.json` — MV3, one permission (`sidePanel`), no host permissions
- `background.js` — three lines, so the toolbar icon opens the panel
- `index.html` — the upstream page with the PWA bits removed
- `icons/icon-{16,32,48,128}.png` — extension sizes, thicker strokes at the
  small end so the diamond survives the toolbar

The PWA `manifest.json` and `sw.js` are deliberately **not** here: MV3 reserves
the first filename, and Chrome would try to run the second as an extension
service worker.

## Layout

```
manifest.json        MV3 manifest
background.js        makes the toolbar icon open the panel
index.html           derived from upstream by tools/sync.sh
styles.css           the Retro '82 look, verbatim
js/                  the app, verbatim from upstream
icons/               PWA 192 + extension 16/32/48/128
vendor/NOTICE.md     provenance: what came from where, and what changed
tools/sync.sh        re-copy from the upstream checkout
tools/gen_icons.js   regenerates icons/ (hand-rolled PNG encoder, no deps)
tests/extension_smoke.js   drives the built extension in headless Chromium
build.sh             assemble ./dist/idkwhen/ and verify it
release.sh           zip it, optionally publish a GitHub release
dist/idkwhen/        the built extension — what you load into Chrome
```

## Tests

```
./build.sh
node tests/extension_smoke.js
```

The smoke test loads the built folder into a headless Chromium over the DevTools
protocol and drives it: the panel renders at 360 px, no element overflows at
320 or 360 px, adding a city by search works and survives a reload, globe mode
opens and fits, and **nothing logs a console error or a CSP violation** — that
last one is the regression guard for the inline-script strip.

It finds a Chromium on its own (`--browser /path/to/chrome`, or `$CHROME`) and
cleans up its profile unless you pass `--keep`.

The app's own logic suites still live upstream (`tests/checks.js`, 457
assertions, and `tests/dom_smoke.js`) and are not duplicated here.

## Notes

- **Your city list is separate from the website's.** The extension has its own
  storage origin, so cities added in the panel stay in the panel. They do
  survive browser restarts.
- **No permissions worth worrying about.** `sidePanel` is the only one. No host
  access, no tabs, no history, and the app makes zero network requests — every
  coastline, city and greeting is in the shipped JavaScript.
- **Closing the panel loses nothing.** There is no audio or timer to keep alive;
  reopening reloads the page and re-reads your city list.

## License

MIT — see [LICENSE](LICENSE). The clock itself is copied from
[idkwhen](https://github.com/claudejaune/idkwhen), which is itself a browser
port of **Elsewhen** by Jason Fried ([@omacom](https://github.com/omacom)).
Details in [vendor/NOTICE.md](vendor/NOTICE.md).
