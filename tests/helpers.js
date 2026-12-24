// Test helpers: a tiny local web server for the app and a fake Google Apps Script.
// All data here is made up (Test Owner A, rent 100,000). Never put real tenant data in tests.
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".png": "image/png", ".json": "application/json" };

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (p === "/") p = "/index.html";
    const file = path.join(ROOT, path.normalize(p));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

const SCRIPT_URL = "https://script.google.com/macros/s/TEST-FAKE-ID/exec";

// Fake Google copy with made-up records.
function fakeGoogleData() {
  const t = "2026-12-01T00:00:00.000Z";
  const units = [];
  for (const [pre, n] of [["R", 6], ["2ndF", 6], ["F", 6], ["G", 6], ["LG", 6]]) for (let i = 1; i <= n; i++) units.push({ id: pre + i, floor: pre, no: i, status: "Vacant", updatedAt: t });
  return {
    version: 2, units,
    owners: [{ id: "own_test1", name: "Test Owner A", phone: "", cnic: "", units: [], updatedAt: t }],
    accounts: [], outlets: [{ id: "out_test1", name: "Demo Outlet A", unitIds: ["G1"], active: true, updatedAt: t }],
    tenants: [], agreements: [], payments: [], lifts: [], petty: [], cleaning: [], tasks: [], docs: [], staff: [], slips: [], building: [],
    deleted: {}, meta: { created: t, changes: 3, trackFrom: "2026-12" }
  };
}

// Routes the app's calls to Google into a fake server that records every push.
async function fakeGoogle(page) {
  const g = { data: fakeGoogleData(), pushes: [] };
  await page.route("https://script.google.com/**", async route => {
    const body = JSON.parse(route.request().postData() || "{}");
    let out = { ok: true };
    if (body.action === "pull") out = { ok: true, data: g.data };
    else if (body.action === "push") { g.data = body.data; g.pushes.push(body.data); out = { ok: true, savedAt: new Date().toISOString() }; }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(out) });
  });
  return g;
}

async function openApp(browser, url, viewport = { width: 1366, height: 900 }, lockOffer = false) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  if (!lockOffer) await page.addInitScript(() => localStorage.setItem("otm-lock-later", "9999999999999")); // do not offer the app lock in other tests
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  return { context, page, errors };
}

async function gotoMore(page) {
  await page.evaluate(() => { const b = document.querySelector('[data-goto-tab="more"]'); b.click(); });
  await page.waitForSelector("#sync-panel");
}

async function connectSync(page) {
  await gotoMore(page);
  await page.fill("#sync-url", SCRIPT_URL);
  await page.click("[data-sync-connect]");
  await page.waitForFunction(() => /Saved to Google|Sync on|Google sync on/.test(document.querySelector("#sync-pill").textContent));
}

module.exports = { startServer, fakeGoogleData, fakeGoogle, openApp, gotoMore, connectSync, SCRIPT_URL };
