// App lock tests. All data is made up.
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { chromium } = require("playwright");
const { startServer, fakeGoogle, openApp, gotoMore, connectSync } = require("./helpers");

const PIN = "482915";
let srv, browser;
before(async () => { srv = await startServer(); browser = await chromium.launch(); });
after(async () => { await browser.close(); srv.server.close(); });

// Everything in the app's storage, with raw bytes turned into text so that plain words can be searched for.
const storage = page => page.evaluate(() => new Promise(res => {
  const q = indexedDB.open("orion-tower-manager");
  q.onsuccess = () => {
    const st = q.result.transaction("kv").objectStore("kv"), out = {};
    st.openCursor().onsuccess = async e => {
      const c = e.target.result; if (c) { out[c.key] = c.value; return c.continue(); }
      q.result.close();
      const text = async v => v instanceof Blob ? v.text() : v instanceof ArrayBuffer ? new TextDecoder("latin1").decode(v) : ArrayBuffer.isView(v) ? "bytes" : v && typeof v === "object" ? "{" + (await Promise.all(Object.entries(v).map(async ([k, x]) => k + ":" + await text(x)))).join() + "}" : String(v);
      const o = {}; for (const k in out) o[k] = { text: await text(out[k]), e: out[k] && out[k].e };
      res({ all: o, lock: out.lock && { fails: out.lock.fails, until: out.lock.until, pend: out.lock.pend, auto: out.lock.auto, print: !!out.lock.print } });
    };
  };
}));
const put = (page, k, v) => page.evaluate(([k, v]) => new Promise(res => { const q = indexedDB.open("orion-tower-manager"); q.onsuccess = () => { const t = q.result.transaction("kv", "readwrite"); t.objectStore("kv").put(v.blob ? new Blob([v.blob], { type: "text/plain" }) : v, k); t.oncomplete = () => { q.result.close(); res(); }; }; }), [k, v]);
const type = async (page, pin) => { for (const n of pin) await page.keyboard.press(n); };
const title = (page, t) => page.waitForFunction(t => !document.querySelector("#lock-root").hidden && document.querySelector("#lock-root").textContent.includes(t), t);
const isOpen = page => page.waitForFunction(() => document.querySelector("#lock-root").hidden && document.querySelector("#view").innerHTML.length > 50);
const go = (page, a) => page.click(`#lock-root [data-lk="${a}"]`);

async function start(sync = true, url = srv.url) {
  const a = await openApp(browser, url, { width: 412, height: 915 });
  a.google = await fakeGoogle(a.page);
  await a.page.goto(url);
  await a.page.waitForFunction(() => document.querySelector("#view").innerHTML.length > 50);
  if (sync) {
    await gotoMore(a.page);
    await connectSync(a.page);
    await a.page.waitForFunction(() => document.querySelector("#sync-pill").textContent.includes("Saved"));
  } else await gotoMore(a.page);
  return a;
}
async function setUp(page, pin = PIN) {
  await page.click('[data-lock="setup"]'); await go(page, "go");
  await title(page, "Make a 6-number PIN"); await type(page, pin);
  await title(page, "Type the same PIN again"); await type(page, pin);
}
async function openWith(page, pin = PIN) { await title(page, "Enter your PIN"); await type(page, pin); await isOpen(page); }

test("lock: set-up scrambles every record, and the PIN brings the same records back", async () => {
  const { context, page, errors } = await start();
  await put(page, "photo:p1", "data:image/png;base64,PLAINPHOTO"); await put(page, "file:f1", { blob: "PLAINFILE" });
  const before = await storage(page); assert.match(before.all.data.text, /Test Owner A/);
  await setUp(page); await isOpen(page);
  const s = await storage(page);
  assert.deepEqual(Object.keys(s.all).sort(), ["data", "file:f1", "lock", "photo:p1", "sync"]);
  for (const k of ["data", "sync", "photo:p1", "file:f1"]) assert.equal(s.all[k].e, 1, k);
  assert.doesNotMatch(JSON.stringify(s.all), /Test Owner|Demo Outlet|PLAINPHOTO|PLAINFILE|script\.google|482915/);
  await page.reload(); await title(page, "Enter your PIN");
  assert.equal(await page.evaluate(() => document.querySelector("#view").textContent.includes("Demo Outlet")), false);
  await openWith(page);
  await gotoMore(page); await page.fill("#q", "Demo Outlet"); await page.waitForFunction(() => document.querySelector("#results").textContent.includes("Demo Outlet A"));
  assert.deepEqual(errors, []); await context.close();
});

test("lock: easy PINs are refused, and the two PINs must match", async () => {
  const { context, page } = await start(false);
  await page.click('[data-lock="setup"]'); await go(page, "go");
  for (const p of ["111111", "123456", "654321", "121212", "123123", "112233"]) { await type(page, p); await title(page, "easy to guess"); }
  await type(page, PIN); await title(page, "Type the same PIN again"); await type(page, "482916"); await title(page, "do not match");
  assert.equal((await storage(page)).all.lock, undefined); await context.close();
});

test("lock: if turning on fails half way, the old records stay as they were", async () => {
  const { context, page } = await start();
  const before = await storage(page);
  await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { if (k === "tmp:sync") throw new DOMException("no space", "QuotaExceededError"); return put.call(this, v, k); }; });
  await setUp(page); await title(page, "The lock was not turned on"); await go(page, "later"); await isOpen(page);
  const s = await storage(page); assert.deepEqual(s.all, before.all); await context.close();
});

test("lock: 5 wrong tries mean a wait that a restart does not remove, and nothing is deleted", async () => {
  const { context, page } = await start(); await setUp(page); await isOpen(page); await page.reload();
  await title(page, "Enter your PIN");
  await type(page, "000000"); await title(page, "4 tries left");
  await page.reload(); await title(page, "Enter your PIN");
  for (const left of ["3 tries", "2 tries", "1 try"]) { await type(page, "000000"); await title(page, left + " left"); }
  await type(page, "000000"); await title(page, "Too many wrong tries"); await title(page, "Your data is safe");
  await page.reload(); await title(page, "Too many wrong tries");
  assert.equal(await page.locator("#lock-root [data-num]").count(), 0);
  const s = await storage(page); assert.equal(s.lock.fails, 5); assert.equal(s.all.data.e, 1);
  await page.evaluate(() => new Promise(res => { const q = indexedDB.open("orion-tower-manager"); q.onsuccess = () => { const st = q.result.transaction("kv", "readwrite").objectStore("kv"); st.get("lock").onsuccess = e => { const l = e.target.result; l.until = Date.now() - 1; st.put(l, "lock").onsuccess = () => { q.result.close(); res(); }; }; }; }));
  await page.reload(); await openWith(page); assert.equal((await storage(page)).lock.fails, 0); await context.close();
});

test("lock: forgot PIN opens with the sync key and makes a new PIN", async () => {
  const { context, page } = await start();
  const key = await page.evaluate(() => new Promise(res => { const q = indexedDB.open("orion-tower-manager"); q.onsuccess = () => { q.result.transaction("kv").objectStore("kv").get("sync").onsuccess = e => { res(e.target.result.key); q.result.close(); }; }; }));
  await setUp(page); await isOpen(page); await page.reload(); await title(page, "Enter your PIN");
  await go(page, "link"); await title(page, "Paste your sync key"); await go(page, "key");
  await page.fill("#lk-secret", "wrong-key"); await go(page, "go"); await title(page, "does not open the app");
  await page.fill("#lk-secret", " " + key + " "); await go(page, "go");
  await title(page, "Make a 6-number PIN"); await type(page, "739164"); await title(page, "Type the same PIN again"); await type(page, "739164"); await isOpen(page);
  await page.reload(); await title(page, "Enter your PIN"); await type(page, PIN); await title(page, "Wrong PIN"); await type(page, "739164"); await isOpen(page);
  await context.close();
});

test("lock: with sync off a recovery code is shown once and opens the app", async () => {
  const { context, page } = await start(false); await setUp(page);
  await title(page, "Write down this recovery code"); const code = await page.textContent("#lk-code"); assert.match(code, /^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/);
  await go(page, "ok"); await isOpen(page); assert.equal((await storage(page)).lock.pend, -1);
  await page.reload(); await title(page, "Enter your PIN"); await go(page, "link"); await title(page, "would lose everything"); await go(page, "key");
  await page.fill("#lk-secret", code.toLowerCase().replace(/-/g, " ")); await go(page, "go"); await title(page, "Make a 6-number PIN"); await context.close();
});

test("lock: start clean empties only this device, after a second question", async () => {
  const { context, page, google } = await start(); await setUp(page); await isOpen(page); await page.reload(); await title(page, "Enter your PIN");
  const pushes = google.pushes.length;
  await go(page, "link"); await go(page, "clean"); await title(page, "This cannot be undone"); await go(page, "yes");
  await isOpen(page); await page.waitForTimeout(500);
  assert.equal((await storage(page)).all.lock, undefined); assert.equal(google.pushes.length, pushes); assert.equal(google.data.owners.length, 1); await context.close();
});

test("lock: locks after the app is left, keeps an open form, and stops sync meanwhile", async () => {
  const { context, page, google, errors } = await start(); await setUp(page); await isOpen(page);
  await page.clock.install();
  const leave = async ms => {
    await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".shell")).display), "none");
    await page.clock.fastForward(ms);
    await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  };
  await leave(20000); await isOpen(page);
  await gotoMore(page); await page.click(`#view [data-goto-tab="people"]`);
  const add = page.locator("#view button", { hasText: /^\+/ }).first(); await add.click();
  const box = page.locator("#modal-root input[type=text], #modal-root input:not([type])").first(); await box.fill("Half typed name");
  await leave(61000); await title(page, "Enter your PIN");
  assert.equal(await page.isVisible("#modal-root"), false);
  const n = google.pushes.length; await page.clock.fastForward(120000); assert.equal(google.pushes.length, n);
  await openWith(page); assert.equal(await box.inputValue(), "Half typed name"); assert.equal(await box.isVisible(), true);
  assert.deepEqual(errors, []); await context.close();
});

test("lock: change PIN, lock time, lock now and turning off", async () => {
  const { context, page } = await start(); await setUp(page); await isOpen(page); await gotoMore(page);
  await page.click('[data-lock="auto"][data-min="5"]'); await page.waitForFunction(() => document.querySelector('[data-min="5"]').getAttribute("aria-pressed") === "true"); assert.equal((await storage(page)).lock.auto, 5);
  await page.click('[data-lock="pin"]'); await type(page, PIN); await title(page, "Make a 6-number PIN"); await type(page, "739164"); await title(page, "same PIN again"); await type(page, "739164"); await isOpen(page);
  await page.click('[data-lock="now"]'); await openWith(page, "739164"); await gotoMore(page);
  await page.click('[data-lock="off"]'); await title(page, "Turn the lock off"); await type(page, "000000"); await title(page, "4 tries left"); await type(page, "739164"); await isOpen(page);
  const s = await storage(page); assert.equal(s.all.lock, undefined); assert.match(s.all.data.text, /Test Owner A/); assert.equal(s.all.sync.e, undefined);
  await page.reload(); await isOpen(page); await context.close();
});

test("lock: change sync key is saved only when Google accepts it, and it survives a lock in between", async () => {
  const { context, page } = await start(); await setUp(page); await isOpen(page);
  let accept = ""; const used = [];
  await page.route("https://script.google.com/**", async r => { const b = JSON.parse(r.request().postData()); used.push(b.key); if (b.key === accept) return r.fallback(); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, error: "wrong key" }) }); });
  await gotoMore(page); await page.click('[data-lock="rotate"]'); await title(page, "Change the sync key"); const nk = await page.textContent("#lock-root .lk-code"); assert.match(nk, /^[0-9a-f]{24}$/);
  await go(page, "check"); await title(page, "still has the old key");
  await page.reload(); await openWith(page); await gotoMore(page); await page.click('[data-lock="rotate"]'); await title(page, "Change the sync key"); assert.equal(await page.textContent("#lock-root .lk-code"), nk);
  accept = nk; await go(page, "check"); await title(page, "The sync key is changed"); await go(page, "done"); await isOpen(page);
  await page.reload(); await title(page, "Enter your PIN"); await go(page, "link"); await go(page, "key"); await page.fill("#lk-secret", nk); await go(page, "go"); await title(page, "Make a 6-number PIN"); await context.close();
});

test("lock: an old window cannot write plain records over locked ones", async () => {
  const { context, page } = await start(); const old = await context.newPage();
  await old.addInitScript(() => { delete window.BroadcastChannel; }); await fakeGoogle(old); await old.goto(srv.url); await isOpen(old);
  await setUp(page); await isOpen(page);
  await old.evaluate(() => document.querySelector('[data-goto-tab="more"]').click()); await old.click("[data-sync-now]").catch(() => {});
  await title(old, "Enter your PIN"); assert.equal((await storage(page)).all.data.e, 1); await context.close();
});

test("lock: missing or damaged records are never replaced by an empty list", async () => {
  const { context, page } = await start(); await setUp(page); await isOpen(page);
  await page.goto(srv.url + "manifest.webmanifest");
  await page.evaluate(() => new Promise(res => { const q = indexedDB.open("orion-tower-manager"); q.onsuccess = () => { const t = q.result.transaction("kv", "readwrite"); t.objectStore("kv").delete("data"); t.oncomplete = () => { q.result.close(); res(); }; }; }));
  await page.goto(srv.url); await title(page, "Enter your PIN"); await type(page, PIN); await title(page, "could not be opened");
  assert.equal((await storage(page)).all.data, undefined); await context.close();
});

test("lock: fingerprint opens the app, also after a forgotten PIN", async () => {
  const url = srv.url.replace("127.0.0.1", "localhost"), { context, page, errors } = await start(true, url);
  const cdp = await context.newCDPSession(page); await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", ctap2Version: "ctap2_1", transport: "internal", hasResidentKey: true, hasUserVerification: true, hasPrf: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await setUp(page); await title(page, "Open with your fingerprint?"); await go(page, "go"); await isOpen(page); assert.equal((await storage(page)).lock.print, true);
  await page.reload(); await isOpen(page); // opened by the fingerprint alone
  // the reader is waiting for a finger, and "Forgot PIN?" is used instead
  await cdp.send("WebAuthn.setAutomaticPresenceSimulation", { authenticatorId, enabled: false });
  await page.reload(); await title(page, "or enter your PIN"); await go(page, "link"); await title(page, "Use your fingerprint");
  await cdp.send("WebAuthn.setAutomaticPresenceSimulation", { authenticatorId, enabled: true });
  await go(page, "print"); await title(page, "Make a 6-number PIN"); await type(page, "739164"); await title(page, "same PIN again"); await type(page, "739164"); await isOpen(page);
  // a finger that is not accepted does not open the app; the new PIN does
  await cdp.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified: false });
  await page.reload(); await title(page, "Enter your PIN"); await page.waitForTimeout(300); assert.equal(await page.isVisible("#lock-root"), true);
  await openWith(page, "739164");
  assert.deepEqual(errors.filter(e => !/WebAuthn|NotAllowed/.test(e)), []); await context.close();
});

test("lock: a new device with records is offered the lock once, and Later is respected", async () => {
  const a = await openApp(browser, srv.url, { width: 412, height: 915 }, true); const { page, context } = a; await page.goto(srv.url); await isOpen(page); // empty app: no offer
  await fakeGoogle(page); await connectSync(page); await page.waitForFunction(() => document.querySelector("#sync-pill").textContent.includes("Saved"));
  await page.reload(); await title(page, "Lock this app"); await go(page, "later"); await isOpen(page); await page.reload(); await isOpen(page); await context.close();
});

test("lock: leaving the app while choosing a new PIN locks it again", async () => {
  const { context, page } = await start(false); await setUp(page); const code = await page.textContent("#lk-code"); await go(page, "ok"); await isOpen(page);
  await page.reload(); await title(page, "Enter your PIN"); await go(page, "link"); await go(page, "key"); await page.fill("#lk-secret", code); await go(page, "go"); await title(page, "Make a 6-number PIN");
  await page.clock.install();
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.clock.fastForward(61000);
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await title(page, "Enter your PIN"); await type(page, "739164"); await title(page, "Wrong PIN"); await type(page, PIN); await isOpen(page); await context.close();
});
