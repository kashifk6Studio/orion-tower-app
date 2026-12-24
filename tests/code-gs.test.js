// Tests for google-sync/Code.gs with a fake Google Drive (no real Google account). Run: npm test
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function fakeDrive() {
  let ids = 0;
  const mkFolder = name => ({ name, id: "folder" + (++ids), getId() { return this.id; }, folders: [], files: [],
    getFoldersByName(n) { const f = this.folders.filter(x => x.name === n); return it(f); },
    getFiles() { return it(this.files.filter(x => !x.trashed)); },
    createFolder(n) { const f = mkFolder(n); this.folders.push(f); return f; },
    getFilesByName(n) { return it(this.files.filter(x => x.name === n && !x.trashed)); },
    createFile(n, txt) { const f = typeof n === "object" ? mkFile(n.name, n.txt) : mkFile(n, typeof txt === "string" ? txt : ""); f.parent = this; all[f.id] = f; this.files.push(f); return f; } });
  const all = {};
  const mkFile = (name, txt) => ({ name, txt, id: "file" + (++ids), getId() { return this.id; }, getParents() { return it([this.parent]); }, trashed: false, setContent(t) { this.txt = t; }, getBlob() { const s = this; return { getDataAsString: () => s.txt, getContentType: () => "image/jpeg", getBytes: () => s.txt }; }, getSize() { return this.txt.length; }, moveTo(to) { this.parent.files = this.parent.files.filter(x => x !== this); this.parent = to; to.files.push(this); }, getLastUpdated: () => new Date(), setTrashed(v) { this.trashed = v; } });
  const it = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const root = mkFolder("root");
  return { root, DriveApp: { getRootFolder: () => root, getFileById: id => { if (!all[id]) throw new Error("No item with the given ID could be found: " + id); return all[id]; } } };
}

const KEY = "made-up-test-key"; // not a real key
function load({ key = KEY, busy = false } = {}) {
  const d = fakeDrive(), cells = [], log = [], triggers = [];
  const ctx = { DriveApp: d.DriveApp, JSON, Object, Array, Math, String, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: n => n === "ORION_KEY" ? key : null }) },
    ScriptApp: { getProjectTriggers: () => triggers.map(n => ({ getHandlerFunction: () => n })), newTrigger: n => ({ timeBased: () => ({ everyMinutes: m => ({ create() { triggers.push(n); } }) }) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !busy, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ setMimeType: () => t }) },
    console: { error: e => log.push(String(e)) },
    Utilities: { newBlob: (txt, mime, name) => ({ txt, mime, name }), base64Decode: x => x, base64Encode: x => x, formatDate: (dt, tz, fmt) => fmt === "yyyy-MM-dd" ? "2026-12-12" : "2026-12-12-101500" },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => null, insertSheet: () => ({ clearContents() {}, getRange: () => ({ setValues(v) { cells.push(v); }, setFontWeight() {} }), setFrozenRows() {} }) }) } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "google-sync", "Code.gs"), "utf8"), ctx);
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }));
  return { ctx, root: d.root, post, cells, log, triggers };
}
const sub = (root, ...names) => names.reduce((f, n) => f && f.folders.find(x => x.name === n), root);
const data = n => ({ units: [{ id: "G1" }], owners: Array.from({ length: n }, (_, i) => ({ id: "own" + i, name: "Test Owner " + i })), payments: [] });

test("the first daily backup of the day is never overwritten", () => {
  const { ctx, root } = load();
  ctx.push({ data: data(2) });
  ctx.push({ data: data(3) });
  const daily = sub(root, "Orion Tower App", "Daily backups").files;
  assert.strictEqual(daily.length, 1);
  assert.strictEqual(JSON.parse(daily[0].txt).owners.length, 2);
});

test("a push with fewer records keeps a safety copy of the old Google data", () => {
  const { ctx, root } = load();
  ctx.push({ data: data(2) });
  ctx.push({ data: data(0) });
  const safe = sub(root, "Orion Tower App", "Safety copies");
  assert.ok(safe, "Safety copies folder made");
  assert.strictEqual(safe.files.length, 1);
  assert.strictEqual(JSON.parse(safe.files[0].txt).owners.length, 2);
});

test("a normal push that adds records makes no safety copy", () => {
  const { ctx, root } = load();
  ctx.push({ data: data(1) });
  ctx.push({ data: data(2) });
  assert.strictEqual(sub(root, "Orion Tower App", "Safety copies"), undefined);
});

test("a photo saved by the app can be opened again", () => {
  const { post } = load();
  const { fileId } = post({ key: KEY, action: "putFile", name: "pay1.jpg", mime: "image/jpeg", base64: "PHOTO" });
  assert.deepStrictEqual(post({ key: KEY, action: "getFile", fileId }), { ok: true, mime: "image/jpeg", base64: "PHOTO" });
});

test("files outside Photos and documents are refused, with the same answer as a missing file", () => {
  const { ctx, root, post } = load();
  const other = root.createFile("private.pdf", "PRIVATE");
  ctx.push({ data: data(1) });
  const orionData = sub(root, "Orion Tower App").files[0];
  for (const fileId of [other.id, orionData.id, "nope", "", undefined])
    assert.deepStrictEqual(post({ key: KEY, action: "getFile", fileId }), { ok: false, error: "file not found" });
});

test("no key saved, an empty key or a wrong key opens nothing", () => {
  for (const [key, sent] of [[null, ""], [null, undefined], ["", ""], [KEY, "wrong"], [KEY, undefined]])
    assert.deepStrictEqual(load({ key }).post({ key: sent, action: "pull" }), { ok: false, error: "wrong key" });
  assert.deepStrictEqual(load().post("null"), { ok: false, error: "wrong key" });
});

test("error details stay in the log and are not sent to the caller", () => {
  const { ctx, post, log } = load();
  ctx.pull = () => { throw new Error("secret detail /folder/123"); };
  assert.deepStrictEqual(post({ key: KEY, action: "pull" }), { ok: false, error: "script error" });
  assert.match(log[0], /secret detail/);
  assert.deepStrictEqual(load({ busy: true }).post({ key: KEY, action: "pull" }), { ok: false, error: "busy" });
});

test("typed text that starts like a formula is stored as plain text, numbers stay numbers", () => {
  const { ctx, cells } = load();
  ctx.push({ data: data(1), tables: { T: [["Name", "Rent", "Phone"], ["=IMPORTXML(1)", -500, "+92 300 0000000"]] } });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(cells[0][1])), ["'=IMPORTXML(1)", -500, "'+92 300 0000000"]);
});

test("the script file holds no key", () => {
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, "..", "google-sync", "Code.gs"), "utf8"), /SECRET\s*=/);
});

/* ---- payments sent by message ---- */
const records = () => ({ units: [{ id: "G1" }], owners: [], outlets: [{ id: "out1", name: "Demo Outlet A" }], accounts: [{ id: "acc1" }, { id: "acc2" }],
  agreements: [{ id: "ag1", outletId: "out1", scMode: "separate" }, { id: "ag2", outletId: "out1", scMode: "included" }], payments: [{ id: "pay_old", agreementId: "ag1", month: "2026-11", rentAmount: 100000, updatedAt: "2026-11-05T00:00:00.000Z" }], deleted: {} });
const entry = x => ({ action: "add", id: "20261224-demo-1", agreementId: "ag1", outlet: "Demo Outlet A", month: "2026-12", date: "2026-12-20", rentAmount: 90000, taxAmount: 10000, scAmount: 5000, splits: [{ accountId: "acc1", amount: 90000 }, { accountId: "acc2", amount: 5000 }], ...x });
function entries() {
  const s = load(); s.ctx.push({ data: records() }); s.ctx.setUpEntries();
  const box = sub(s.root, "Orion Tower App", "New entries");
  return { ...s, box, send: x => box.createFile("e.json", typeof x === "string" ? x : JSON.stringify(x)), now: () => JSON.parse(sub(s.root, "Orion Tower App").files[0].txt),
    results: n => sub(box, n).files.map(f => JSON.parse(f.txt).result) };
}

test("message entry: added once, with the split, and set-up makes one timer only", () => {
  const s = entries(); s.ctx.setUpEntries(); assert.deepStrictEqual(s.triggers, ["checkEntries"]);
  s.send(entry()); s.ctx.checkEntries(); s.ctx.checkEntries();
  s.send(entry()); s.ctx.checkEntries(); // the same file again
  const ps = s.now().payments.filter(p => p.id === "pay_msg_20261224-demo-1");
  assert.strictEqual(ps.length, 1); assert.strictEqual(s.now().payments.length, 2);
  assert.strictEqual(ps[0].outletId, "out1"); assert.strictEqual(ps[0].taxAmount, 10000); assert.strictEqual(ps[0].splits.length, 2);
  assert.deepStrictEqual(s.results("Saved"), ["SAVED", "SAVED"]); assert.strictEqual(s.box.files.length, 0);
});

test("message entry: anything unclear is refused and the records do not change", () => {
  const s = entries(), was = JSON.stringify(s.now());
  const bad = [["not json", /could not be read/], [entry({ agreementId: "x" }), /agreement/], [entry({ outlet: "Demo Outlet B" }), /outlet name/], [entry({ month: "2026-13" }), /month/], [entry({ date: "2026-02-30" }), /date/], [entry({ date: "2099-01-01" }), /future/],
    [entry({ rentAmount: "90000" }), /whole rupees/], [entry({ rentAmount: -1 }), /whole rupees/], [entry({ rentAmount: 90000.5 }), /whole rupees/], [entry({ rentAmount: 90001 }), /add up/], [entry({ splits: [{ accountId: "zz", amount: 95000 }] }), /bank account/],
    [entry({ agreementId: "ag2" }), /service charges/], [entry({ rentDiscount: 100 }), /reason/], [entry({ rentAmount: 0, taxAmount: 0, scAmount: 0, splits: [] }), /no amount/], [entry({ id: "" }), /proper id/], [entry({ action: "wipe" }), /Unknown/],
    [entry({ month: "2026-11", rentAmount: 100000, taxAmount: 0, scAmount: 0, splits: [{ accountId: "acc1", amount: 100000 }] }), /already in the records/]];
  for (const [x, why] of bad) { s.send(x); s.ctx.checkEntries(); const r = s.results("Not saved"); assert.match(r[r.length - 1], why); }
  assert.strictEqual(JSON.stringify(s.now()), was); assert.deepStrictEqual(s.results("Saved"), []);
});

test("message entry: a phone that saves older records at the same time does not lose it", () => {
  const s = entries(), phone = s.now(); s.send(entry()); s.ctx.checkEntries();
  s.post({ key: KEY, action: "push", data: phone });
  assert.ok(s.now().payments.some(p => p.id === "pay_msg_20261224-demo-1"));
  const d = s.now(); d.payments = d.payments.filter(p => !p.id.startsWith("pay_msg")); d.deleted = { "pay_msg_20261224-demo-1": "2099-01-01T00:00:00.000Z" };
  s.post({ key: KEY, action: "push", data: d }); // deleted in the app: stays deleted
  assert.strictEqual(s.now().payments.length, 1);
});

test("message entry: can be taken back, but a payment typed in the app cannot", () => {
  const s = entries(); s.send(entry()); s.ctx.checkEntries(); const phone = s.now();
  s.send({ action: "cancel", id: "20261224-demo-1" }); s.ctx.checkEntries(); assert.deepStrictEqual(s.now().payments.map(p => p.id), ["pay_old"]);
  s.post({ key: KEY, action: "push", data: phone }); assert.deepStrictEqual(s.now().payments.map(p => p.id), ["pay_old"]); // an older phone copy does not bring it back
  s.send({ action: "cancel", id: "old" }); s.ctx.checkEntries(); assert.strictEqual(s.now().payments.length, 1); assert.match(s.results("Not saved")[0], /not found/);
});

test("message entry: a problem while reading entries never stops the sync", () => {
  const s = entries(); s.ctx.readEntries = () => { throw new Error("drive is slow"); };
  assert.strictEqual(s.post({ key: KEY, action: "pull" }).ok, true);
});
