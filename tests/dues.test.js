// Dues rules: ended agreements and extra rent. Run: npm test
// Uses made-up data only. "Today" is fixed at 22 Dec 2026.
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { chromium } = require("playwright");
const { startServer, openApp } = require("./helpers");

let srv, browser;
before(async () => { srv = await startServer(); browser = await chromium.launch(); });
after(async () => { await browser.close(); srv.server.close(); });

const T = "2026-10-01T00:00:00.000Z";
const agr = (id, out, unit, extra = {}) => ({ id, outletId: out, unitIds: [unit], ownerIds: [], agreementDate: "2026-10-01", rentStart: "2026-10-01", rentHistory: [{ from: "2026-10-01", rent: 100000 }], phases: [], scMode: "none", scAmount: null, rentAccountIds: [], scAccountIds: [], dueDay: 10, increasePct: 10, renewMonths: 11, nextRenewal: "2027-09-01", active: true, renewals: [], updatedAt: T, ...extra });
const pay = (id, ag, out, month, rent, extra = {}) => ({ id, agreementId: ag, outletId: out, month, date: month + "-05", rentAmount: rent, taxAmount: 0, scAmount: 0, rentDiscount: 0, scDiscount: 0, splits: rent ? [{ accountId: "acc_cash", amount: rent }] : [], updatedAt: T, ...extra });

async function start({ agreements, payments = [], trackFrom = "2026-10" }) {
  const { context, page, errors } = await openApp(browser, srv.url);
  await page.clock.setFixedTime(new Date("2026-12-22T09:00:00"));
  await page.goto(srv.url);
  await page.waitForSelector(".nav-btn");
  const units = [];
  for (const pre of ["R", "2ndF", "F", "G", "LG"]) for (let i = 1; i <= 6; i++) units.push({ id: pre + i, floor: pre, no: i, status: "Vacant", updatedAt: T });
  const outlets = [["out_a", "Demo Outlet A", "G1"], ["out_b", "Demo Outlet B", "G2"]].map(([id, name, u]) => ({ id, name, unitIds: [u], active: true, updatedAt: T }));
  const data = { version: 2, units, outlets, agreements, payments, owners: [], tenants: [], accounts: [], lifts: [], petty: [], cleaning: [], tasks: [], docs: [], staff: [], slips: [], building: [], deleted: {}, meta: { created: T, changes: 1, trackFrom, histFrom: "2026-10" } };
  await page.evaluate(data => new Promise(res => {
    const r = indexedDB.open("orion-tower-manager");
    r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(data, "data"); tx.oncomplete = () => { r.result.close(); res(); }; };
  }), data);
  await page.reload();
  await page.waitForSelector(".nav-btn");
  const saved = () => page.evaluate(() => new Promise(res => { const r = indexedDB.open("orion-tower-manager"); r.onsuccess = () => { const g = r.result.transaction("kv").objectStore("kv").get("data"); g.onsuccess = () => { r.result.close(); res(g.result); }; }; }));
  const nav = t => page.evaluate(t => [...document.querySelectorAll(".nav-btn")].find(b => b.textContent.includes(t)).click(), t);
  const money = async tab => { await nav("Money"); await page.click(`[data-mtab="${tab}"]`); };
  const late = async () => { await money("late"); return page.$$eval(".list .item", xs => xs.map(x => x.innerText.replace(/\s+/g, " "))); };
  const month = async ym => { await money("month"); for (let i = 0; i < 24; i++) { const cur = await page.$eval("[data-mym]", b => b.dataset.mym); const [y, m] = cur.split("-").map(Number); const shown = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; if (shown === ym) break; await page.click(shown < ym ? '[aria-label="Next month"]' : '[aria-label="Previous month"]'); }
    return page.$$eval("table.tbl tbody tr", xs => xs.map(x => x.innerText.replace(/\s+/g, " "))); };
  const done = async () => { assert.deepStrictEqual(errors, []); await context.close(); };
  return { page, nav, saved, money, late, month, done };
}

test("marking an agreement Ended keeps its unpaid months, and stops new ones", async () => {
  const s = await start({ agreements: [agr("agr_a", "out_a", "G1"), agr("agr_b", "out_b", "G2")], payments: ["2026-10", "2026-11", "2026-12"].map((m, i) => pay("pb" + i, "agr_b", "out_b", m, 100000)) });
  assert.strictEqual((await s.late()).length, 3);
  await s.nav("Agreements");
  await s.page.click('[data-go-ag="agr_a"]');
  await s.page.click('[data-act="edit-ag"]');
  await s.page.selectOption('#mform [name="active"]', "0");
  await s.page.click('#mform button[type="submit"], button:text-is("Save")');
  await s.page.waitForFunction(() => /ended/i.test(document.querySelector("main").innerText));
  assert.strictEqual((await s.saved()).agreements.find(a => a.id === "agr_a").endedYM, "2026-12");
  assert.strictEqual((await s.late()).length, 3);
  assert.ok((await s.month("2026-12")).some(r => /Demo Outlet A.*Late/.test(r)));
  assert.ok(!(await s.month("2027-01")).some(r => /Demo Outlet A/.test(r)));
  await s.done();
});

test("an ended agreement owes only up to its last month, and its payment goes to the right outlet", async () => {
  const s = await start({ agreements: [agr("agr_b", "out_b", "G2", { rentStart: "2026-12-01" }), agr("agr_a", "out_a", "G1", { active: false, endedYM: "2026-10" })], payments: [pay("pb", "agr_b", "out_b", "2026-12", 100000)] });
  const l = await s.late();
  assert.strictEqual(l.length, 1);
  assert.match(l[0], /Demo Outlet A.*Oct 2026.*100,000/);
  await s.page.click('.list [data-act="add-pay"]');
  assert.strictEqual(await s.page.$eval('#mform [name="agreementId"]', x => x.value), "agr_a");
  await s.page.fill('#mform [name="rentAmount"]', "100000");
  await s.page.selectOption('#mform [name="sa"]', "acc_cash");
  await s.page.fill('#mform [name="sv"]', "100000");
  await s.page.click('button:text-is("Save")');
  await s.page.waitForFunction(() => !document.querySelector("#mform"));
  assert.strictEqual((await s.saved()).payments.find(p => p.month === "2026-10").agreementId, "agr_a");
  assert.strictEqual((await s.late()).length, 0);
  await s.done();
});

test("extra rent counts toward the following months", async () => {
  const s = await start({ agreements: [agr("agr_a", "out_a", "G1")], payments: [pay("p1", "agr_a", "out_a", "2026-10", 250000)] });
  assert.match((await s.month("2026-11"))[0], /\+ PKR 100,000 advance.*Paid/);
  assert.match((await s.month("2026-12"))[0], /\+ PKR 50,000 advance.*Late/);
  const l = await s.late();
  assert.strictEqual(l.length, 1);
  assert.match(l[0], /Dec 2026 · PKR 50,000 pending/);
  assert.ok(!/advance/.test((await s.month("2027-01"))[0]));
  await s.done();
});

test("advance rent is used first, then extra rent; a discount makes no extra; older history makes no extra", async () => {
  const s = await start({ trackFrom: "2026-11", agreements: [agr("agr_a", "out_a", "G1", { advanceAmount: 100000, advanceFrom: "2026-11" }), agr("agr_b", "out_b", "G2")],
    payments: [pay("p0", "agr_b", "out_b", "2026-10", 500000), pay("p1", "agr_a", "out_a", "2026-11", 100000), pay("p2", "agr_b", "out_b", "2026-11", 0, { rentDiscount: 150000, rentDiscountReason: "Test" })] });
  const dec = await s.month("2026-12");
  assert.match(dec.find(r => /Outlet A/.test(r)), /\+ PKR 100,000 advance.*Paid/);
  assert.match(dec.find(r => /Outlet B/.test(r)), /PKR 0 Late/);
  await s.done();
});

test("the payment form says where extra rent goes and counts advance rent", async () => {
  const s = await start({ agreements: [agr("agr_a", "out_a", "G1", { rentStart: "2026-12-01", advanceAmount: 100000, advanceFrom: "2026-12" })] });
  await s.money("month");
  await s.page.click('.page-head [data-act="add-pay"]');
  assert.match(await s.page.textContent("#due-box"), /100,000 already covered \(includes advance\)/);
  assert.doesNotMatch(await s.page.textContent("#cautions"), /short/);
  await s.page.fill('#mform [name="rentAmount"]', "40000");
  assert.match(await s.page.textContent("#cautions"), /40,000 more than due for this month\. The extra will count toward the rent of Jan 2027/);
  await s.done();
});
