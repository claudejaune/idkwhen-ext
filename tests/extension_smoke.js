#!/usr/bin/env node
// Loads the built extension into a headless Chromium and drives the panel the
// way a person would. Run ./build.sh first.
//
//   node tests/extension_smoke.js [--browser /path/to/chrome] [--ext dist/idkwhen] [--keep]

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? null : args[at + 1];
};

const EXT = resolve(ROOT, flag("--ext") || "dist/idkwhen");
if (!existsSync(`${EXT}/manifest.json`)) {
  console.error(`no manifest.json in ${EXT} — run ./build.sh first`);
  process.exit(1);
}

const BROWSERS = [
  flag("--browser"),
  process.env.CHROME,
  `${homedir()}/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome`,
  `${homedir()}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browser = BROWSERS.find(existsSync);
if (!browser) {
  console.error("no chromium found; pass --browser /path/to/chrome");
  process.exit(1);
}

const PORT = 9334;
const profile = mkdtempSync(`${tmpdir()}/idkwhen-smoke-`);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn(
  browser,
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--no-first-run",
    "--disable-crash-reporter",
    "--disable-breakpad",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    `--disable-extensions-except=${EXT}`,
    `--load-extension=${EXT}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
chrome.stderr.on("data", () => {});

const json = async (path, method = "GET") =>
  (await fetch(`http://127.0.0.1:${PORT}${path}`, { method })).json();

let failures = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const waitFor = async (predicate, limit = 30000, step = 400) => {
  const deadline = Date.now() + limit;
  for (;;) {
    const value = await predicate();
    if (value) return value;
    if (Date.now() > deadline) return null;
    await sleep(step);
  }
};

const consoleErrors = [];

async function attach(target, label) {
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  if (socket.readyState !== 1) {
    await new Promise((done, reject) => {
      socket.addEventListener("open", done, { once: true });
      socket.addEventListener("error", () => reject(new Error(`websocket to ${target.url} failed`)), { once: true });
    });
  }
  const waiters = new Map();
  let next = 1;
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    const waiter = waiters.get(message.id);
    if (waiter) {
      waiters.delete(message.id);
      waiter(message);
      return;
    }
    if (message.method === "Runtime.exceptionThrown") {
      consoleErrors.push(`[${label}] ${((message.params.exceptionDetails.exception || {}).description) || message.params.exceptionDetails.text}`);
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      consoleErrors.push(`[${label}] ${message.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    }
  });
  const send = (method, params = {}) =>
    new Promise((done, reject) => {
      const id = next++;
      waiters.set(id, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : done(message.result)));
      socket.send(JSON.stringify({ id, method, params }));
    });
  await send("Runtime.enable");
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", {
      expression: `(async () => { ${expression} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  };
  return { send, evaluate, socket };
}

// A body of statements ending in a return, so it can be dropped straight into
// an evaluate() call or wrapped in an arrow for embedding in a bigger one.
const overflowBody = `
  const bad = [];
  document.querySelectorAll("*").forEach((n) => {
    const r = n.getBoundingClientRect();
    if (r.right > window.innerWidth + 1 || r.left < -1) {
      bad.push(String(n.id || n.className || n.tagName).slice(0, 24));
    }
  });
  return bad.length ? bad.slice(0, 4).join(",") : "clean";
`;
const overflowInline = `(() => {${overflowBody}})()`;

let session = null;
let exitCode = 1;
try {
  // Filter on background.js: Chromium runs its own component-extension workers
  // and the first service worker in the list is usually not ours.
  const targets = await waitFor(async () => {
    try {
      const list = await json("/json");
      return list.some((t) => /\/background\.js$/.test(t.url || "")) ? list : null;
    } catch {
      return null;
    }
  });
  if (!targets) throw new Error("the extension service worker never started");
  const extensionId = new URL(targets.find((t) => /\/background\.js$/.test(t.url || "")).url).host;
  check("extension installed", Boolean(extensionId), extensionId);

  const panelTarget = await json(`/json/new?${encodeURIComponent(`chrome-extension://${extensionId}/index.html`)}`, "PUT");
  session = await attach(panelTarget, "panel");
  await sleep(1500);

  // ---- it renders -----------------------------------------------------------
  check("panel renders at 360px", await session.evaluate(`
    return document.querySelectorAll(".row").length >= 1
      && /\\d{1,2}:\\d{2}/.test(document.querySelector(".row .time").textContent);
  `));

  check("hero line names a city", await session.evaluate(`
    const arc = document.querySelector("#hero .here .arc");
    return Boolean(arc) && arc.textContent.includes("here in");
  `) && (await session.evaluate(`return document.querySelector("#hero .title").textContent.includes("World");`)));

  // ---- it fits --------------------------------------------------------------
  for (const width of [320, 360]) {
    await session.send("Emulation.setDeviceMetricsOverride", { width, height: 700, deviceScaleFactor: 1, mobile: false });
    await sleep(700);
    const verdict = await session.evaluate(`return ${overflowInline};`);
    check(`no overflow at ${width}px`, verdict === "clean", verdict);
  }
  await session.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 700, deviceScaleFactor: 1, mobile: false });
  await sleep(500);

  // ---- adding a city works, and sticks --------------------------------------
  const before = await session.evaluate(`return document.querySelectorAll(".row").length;`);
  const added = await session.evaluate(`
    document.getElementById("addBtn").click();
    const input = document.getElementById("searchInput");
    input.value = "Reykjavik";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((done) => setTimeout(done, 400));
    const hits = document.querySelectorAll("#results > *").length;
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await new Promise((done) => setTimeout(done, 500));
    return hits + "|" + document.querySelectorAll(".row").length;
  `);
  const [hits, after] = String(added).split("|").map(Number);
  check("add a city by search", hits >= 1 && after === before + 1, `${hits} match(es), rows ${before} → ${after}`);

  // ---- globe mode -----------------------------------------------------------
  await session.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", text: " ", windowsVirtualKeyCode: 32 });
  await session.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await sleep(1800);
  const globe = await session.evaluate(`
    const c = document.getElementById("globeCanvas");
    return c && c.width > 0 ? c.width + "x" + c.height + "|" + (${overflowInline}) : "no canvas";
  `);
  check("globe mode opens and fits", String(globe).includes("clean"), globe);

  await session.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await session.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(700);

  // ---- the city list survives a reload (localStorage in the extension origin)
  await session.evaluate("location.reload(); return true;").catch(() => {});
  await sleep(2000);
  const persisted = await session.evaluate(`return document.querySelectorAll(".row").length;`);
  check("city list survives a reload", persisted === after, `${persisted} rows after reload, expected ${after}`);

  // ---- nothing complained ---------------------------------------------------
  check("no console errors or CSP violations", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

  exitCode = failures === 0 ? 0 : 1;
} catch (error) {
  console.log(`FAIL  run aborted  (${error && error.message ? error.message : error})`);
  failures++;
} finally {
  if (args.includes("--keep")) {
    console.log(`\nchrome left running on port ${PORT}; profile ${profile}`);
  } else {
    chrome.kill("SIGKILL");
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

console.log(failures === 0 ? "\nall checks passed" : `\n${failures} check(s) failed`);
if (!args.includes("--keep")) process.exit(exitCode);
