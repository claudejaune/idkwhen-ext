# Vendored code: idkwhen

Everything in `js/`, plus `styles.css` and the app markup in `index.html`, is
copied from the **idkwhen** web app. This repository only adds the extension
shell around it.

| | |
|---|---|
| Upstream project | [claudejaune/idkwhen](https://github.com/claudejaune/idkwhen) |
| Upstream commit | `96d6c6d58bb6fa56b5ce5a37534f6ac21acaa857` |
| License | MIT — see [`../LICENSE`](../LICENSE) |
| Upstream's own upstream | **Elsewhen** by Jason Fried ([@omacom](https://github.com/omacom)), MIT |

## Copied verbatim

```
js/theme.js      palette + colour helpers
js/data.js       coastlines, cities, zone coords          [generated upstream]
js/model.js      zones, formatting, overlap, scrub        [generated upstream]
js/globe.js      orthographic projection, sun, moon       [generated upstream]
js/sun.js        sunrise/sunset, lit spans                [generated upstream]
js/sky.js        sky-tint gradient
js/deeptime.js   deep-time clock
js/arc.js        text laid onto a shallow arc
js/greet.js      time-of-day greetings by language        [generated upstream]
js/app.js        the whole UI controller
styles.css       the Retro '82 look
```

The `js/` files marked *generated upstream* are produced by the upstream
`tools/gen.js` from QML sources; they are committed here as generated output,
exactly as upstream commits them. Do not edit them by hand — fix upstream and
re-sync.

## Deliberately not copied

| File | Why |
| --- | --- |
| `sw.js` | Chrome would try to run it as an extension service worker |
| `manifest.json` (PWA) | MV3 reserves that filename for itself |
| `src/`, `tools/gen.js` | the QML porting pipeline, not needed at runtime |
| `tests/checks.js`, `tests/dom_smoke.js` | they test the app, and upstream still owns them |

## Modified

- **`index.html`** — derived, not hand-edited. `tools/sync.sh` strips the
  `<link rel="manifest">`, the apple-touch-icon link, and the inline
  `<script>` that registers the service worker. MV3 forbids inline scripts, so
  that block would be silently refused.
- **`tools/gen_icons.js`** — extended with the 16/32/48/128 extension sizes and
  size-appropriate stroke weights; the PWA 512 and maskable variants were
  dropped.

## Re-syncing

The web app is considered feature complete, so this should rarely be needed.

```
./tools/sync.sh              # pulls from ../idkwhen
./tools/sync.sh /some/path   # or from elsewhere
./build.sh && node tests/extension_smoke.js
```

`sync.sh` refuses to run silently if the upstream markup has changed shape (it
checks that something was actually stripped) and records the new upstream commit
here.
