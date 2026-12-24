// Browser tests for Orion Tower Manager. Run: npm test
// Uses made-up data only.
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { startServer, fakeGoogle, fakeGoogleData, openApp, gotoMore, connectSync } = require("./helpers");

let srv, browser;
before(async () => { srv = await startServer(); browser = await chromium.launch(); });
after(async () => { await browser.close(); srv.server.close(); });

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

test("version is the same in index.html, sw.js and CHANGELOG.md", () => {
  const app = read("index.html").match(/const APP_VERSION="(\d+\.\d+\.\d+)"/)[1];
  const sw = read("sw.js").match(/const VERSION="orion-v(\d+\.\d+\.\d+)"/)[1];
  const log = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+)/m)[1];
  assert.strictEqual(sw, app);
  assert.strictEqual(log, app);
});

test("app opens on PC and phone with no errors, and shows the version", async () => {
  const app = read("index.html").match(/const APP_VERSION="([^"]+)"/)[1];
  for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
    const { context, page, errors } = await openApp(browser, srv.url, vp);
    await page.goto(srv.url);
    await page.waitForSelector(".nav-btn");
    if (vp.width > 900) assert.strictEqual((await page.textContent("#rail-ver")).trim(), "v" + app);
    await gotoMore(page);
    assert.strictEqual((await page.textContent("#more-ver")).trim(), "Orion Tower Manager v" + app);
    assert.deepStrictEqual(errors, []);
    await context.close();
  }
});

test("a fresh start has the 30 units and no outlet or tenant names", async () => {
  const { context, page } = await openApp(browser, srv.url);
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  await gotoMore(page);
  // Read the starting data through the backup text the app makes.
  const data = await page.evaluate(() => new Promise(res => {
    const r = indexedDB.open("orion-tower-manager");
    r.onsuccess = () => { const db = r.result; const st = db.transaction(db.objectStoreNames[0]).objectStore(db.objectStoreNames[0]); const g = st.get("data"); g.onsuccess = () => res(g.result); };
  }));
  assert.strictEqual(data.units.length, 30);
  assert.strictEqual(data.outlets.length, 0);
  assert.strictEqual(data.tenants.length, 0);
  assert.strictEqual(data.owners.length, 0);
  await context.close();
});

for (const action of ["reset", "restore"]) {
  test(`${action} while Google sync is on turns sync off and never changes the Google copy`, async () => {
    const { context, page, errors } = await openApp(browser, srv.url);
    const g = await fakeGoogle(page);
    await page.goto(srv.url);
    await page.waitForSelector(".nav-btn");
    await connectSync(page);
    await page.waitForTimeout(500);
    const pushesBefore = g.pushes.length;
    const googleBefore = JSON.stringify(g.data.owners);
    assert.match(googleBefore, /Test Owner A/);

    await gotoMore(page);
    await page.click(`[data-act="${action}"]`);
    const modal = await page.textContent(".modal");
    assert.match(modal, /Google sync will be turned off first/);
    if (action === "restore") {
      const d = fakeGoogleData();
      for (const k of Object.keys(d)) if (Array.isArray(d[k]) && k !== "units") d[k] = [];
      const empty = { app: "orion-tower-manager", data: d };
      await page.fill("#f-paste", JSON.stringify(empty));
    }
    await page.click('[data-modal="save"]');
    await page.waitForFunction(() => /sync off/i.test(document.querySelector("#sync-pill").textContent));

    // Try every way a sync can start: coming back to the app, internet back on.
    await page.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("online")); });
    await page.waitForTimeout(3500);
    assert.strictEqual(g.pushes.length, pushesBefore, "nothing may be sent to Google after " + action);
    assert.strictEqual(JSON.stringify(g.data.owners), googleBefore);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
}

test("after a reset, turning sync on again brings the Google data back (no wipe)", async () => {
  const { context, page } = await openApp(browser, srv.url);
  const g = await fakeGoogle(page);
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  await connectSync(page);
  await gotoMore(page);
  await page.click('[data-act="reset"]');
  await page.click('[data-modal="save"]');
  await page.waitForFunction(() => /sync off/i.test(document.querySelector("#sync-pill").textContent));
  await connectSync(page);
  await page.waitForTimeout(800);
  assert.match(JSON.stringify(g.data.owners), /Test Owner A/);
  for (const p of g.pushes) assert.ok(p.owners.length >= 1, "a push must never empty the Google copy");
  await context.close();
});

test("home collection card counts advance rent and discounts as covered (made-up data)", async () => {
  const { context, page, errors } = await openApp(browser, srv.url);
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  await page.evaluate(() => new Promise(res => {
    const d = new Date(), ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const t = "2026-12-01T00:00:00.000Z";
    const units = [];
    for (const [pre, n] of [["R", 6], ["2ndF", 6], ["F", 6], ["G", 6], ["LG", 6]]) for (let i = 1; i <= n; i++) units.push({ id: pre + i, floor: pre, no: i, status: "Vacant", updatedAt: t });
    const ag = (id, out, unit, extra) => ({ id, outletId: out, unitIds: [unit], ownerIds: [], agreementDate: ym + "-01", rentStart: ym + "-01", rentHistory: [{ from: ym + "-01", rent: 100000 }], phases: [], scMode: "separate", scAmount: 10000, rentAccountIds: [], scAccountIds: [], dueDay: 10, increasePct: 10, renewMonths: 11, nextRenewal: "", active: true, renewals: [], updatedAt: t, ...extra });
    const data = { version: 2, units, owners: [], accounts: [], tenants: [], lifts: [], petty: [], cleaning: [], tasks: [], docs: [], staff: [], slips: [], building: [], deleted: {},
      outlets: [{ id: "out_a", name: "Demo Outlet A", unitIds: ["G1"], active: true, updatedAt: t }, { id: "out_b", name: "Demo Outlet B", unitIds: ["G2"], active: true, updatedAt: t }],
      // A pays by advance rent and gets a service charges discount; B pays cash.
      agreements: [ag("agr_a", "out_a", "G1", { advanceAmount: 200000, advanceFrom: ym }), ag("agr_b", "out_b", "G2", {})],
      payments: [
        { id: "pay_a", agreementId: "agr_a", outletId: "out_a", month: ym, date: ym + "-05", rentAmount: 0, taxAmount: 0, scAmount: 0, rentDiscount: 0, scDiscount: 10000, scDiscountReason: "Test discount", splits: [], updatedAt: t },
        { id: "pay_b", agreementId: "agr_b", outletId: "out_b", month: ym, date: ym + "-05", rentAmount: 90000, taxAmount: 10000, scAmount: 10000, rentDiscount: 0, scDiscount: 0, splits: [], updatedAt: t }],
      meta: { created: t, changes: 1, trackFrom: ym } };
    const r = indexedDB.open("orion-tower-manager");
    r.onsuccess = () => { const db = r.result; const tx = db.transaction(db.objectStoreNames[0], "readwrite"); tx.objectStore(db.objectStoreNames[0]).put(data, "data"); tx.oncomplete = res; };
  }));
  await page.reload();
  await page.waitForSelector(".nav-btn");
  const card = await page.evaluate(() => [...document.querySelectorAll("section.panel")].find(s => / collection$/.test(s.querySelector("h2")?.textContent || "")).innerText);
  assert.match(card, /PKR 220,000\s+covered of PKR 220,000/);
  assert.match(card, /100%/);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test("the page protection rule (CSP) matches the scripts in index.html", () => {
  const { policy, current } = require("./csp");
  assert.strictEqual(current(read("index.html")), policy(read("index.html")), "run: npm run csp");
});

test("a script or a web call that is not the app's own is blocked", async () => {
  const { context, page } = await openApp(browser, srv.url);
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  const got = await page.evaluate(async () => {
    const s = document.createElement("script"); s.textContent = "window.__bad=1"; document.body.append(s);
    let sent = true; try { await fetch("https://example.com/", { mode: "no-cors" }); } catch (e) { sent = false; }
    return { ran: !!window.__bad, sent };
  });
  assert.deepStrictEqual(got, { ran: false, sent: false });
  await context.close();
});

test("a technical error from Google is shown as a simple message", async () => {
  const { context, page } = await openApp(browser, srv.url);
  await fakeGoogle(page);
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  await connectSync(page);
  await page.route("https://script.google.com/**", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Exception: detail 123" }) }));
  await page.click("[data-sync-now]");
  await page.waitForFunction(() => /Sync problem/.test(document.querySelector("#sync-pill").textContent));
  await gotoMore(page);
  const txt = await page.textContent("body");
  assert.match(txt, /Google sync did not work this time/);
  assert.doesNotMatch(txt, /detail 123/);
  await context.close();
});
