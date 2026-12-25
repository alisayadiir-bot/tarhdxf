import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

// Run against a local Next.js server. Uses the installed Chrome via DevTools.
const base = process.argv[2] || "http://127.0.0.1:3000";
const chrome = process.env.CHROME_PATH || (process.platform === "win32"
  ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : "google-chrome");
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname), "Local server required");
const profile = await mkdtemp(join(tmpdir(), "tarhdxf-ui-qa-"));
const child = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run",
  "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chrome startup timed out")), 20000);
    child.on("error", reject);
    child.on("exit", code => reject(new Error(`Chrome exited: ${code}`)));
    child.stderr.on("data", data => {
      const match = data.toString().match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  const port = new URL(endpoint).port;
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const job = pending.get(message.id);
      if (job) { pending.delete(message.id); message.error ? job.reject(message.error) : job.resolve(message.result); }
    } else if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.text);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await send("Page.enable");
  await send("Runtime.enable");
  const results = [];
  for (const width of [390, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
    for (const path of ["/", "/admin/", "/free/"]) {
      await send("Page.navigate", { url: new URL(path, base).href });
      let ready = false;
      for (let i = 0; i < 100; i++) {
        await new Promise(resolve => setTimeout(resolve, 300));
        try { ready = await evaluate(`document.readyState === "complete" && location.pathname === ${JSON.stringify(path)} && !!document.body?.innerText.trim()`); }
        catch { /* Navigation may replace the execution context. */ }
        if (ready) break;
      }
      assert(ready, `Page failed to load: ${path}`);
      const result = await evaluate(`(() => ({
        title: document.title,
        viewport: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        heading: document.querySelector("h1")?.innerText || null,
        buttons: document.querySelectorAll("button").length,
        direction: document.documentElement.dir,
        productLinks: document.querySelectorAll('a[href*="/product/"]').length
      }))()`);
      assert.equal(result.direction, "rtl", `Expected RTL on ${path}`);
      assert(result.scrollWidth <= result.viewport + 1, `Horizontal overflow at ${width} on ${path}`);
      results.push({ width, path, ...result });
      if (process.env.QA_SCREENSHOTS) {
        const shot = await send("Page.captureScreenshot", { format: "png" });
        await writeFile(join(process.env.QA_SCREENSHOTS, `ui-${width}-${path.replaceAll("/", "_") || "home"}.png`),
          Buffer.from(shot.data, "base64"));
      }
    }
  }
  console.log(JSON.stringify({ results, runtimeExceptions: errors }, null, 2));
} finally {
  socket?.close();
  child.kill();
  await new Promise(resolve => setTimeout(resolve, 500));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
