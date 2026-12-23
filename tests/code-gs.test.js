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
    createFolder(n) { const f = mkFolder(n); this.folders.push(f); return f; },
    getFilesByName(n) { return it(this.files.filter(x => x.name === n && !x.trashed)); },
    createFile(n, txt) { const f = typeof n === "object" ? mkFile(n.name, n.txt) : mkFile(n, typeof txt === "string" ? txt : ""); f.parent = this; all[f.id] = f; this.files.push(f); return f; } });
  const all = {};
  const mkFile = (name, txt) => ({ name, txt, id: "file" + (++ids), getId() { return this.id; }, getParents() { return it([this.parent]); }, trashed: false, setContent(t) { this.txt = t; }, getBlob() { const s = this; return { getDataAsString: () => s.txt, getContentType: () => "image/jpeg", getBytes: () => s.txt }; }, getLastUpdated: () => new Date(), setTrashed(v) { this.trashed = v; } });
  const it = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const root = mkFolder("root");
  return { root, DriveApp: { getRootFolder: () => root, getFileById: id => { if (!all[id]) throw new Error("No item with the given ID could be found: " + id); return all[id]; } } };
}

const KEY = "made-up-test-key"; // not a real key
function load({ key = KEY, busy = false } = {}) {
  const d = fakeDrive(), cells = [], log = [];
  const ctx = { DriveApp: d.DriveApp, JSON, Object, Array, Math, String, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: n => n === "ORION_KEY" ? key : null }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !busy, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ setMimeType: () => t }) },
    console: { error: e => log.push(String(e)) },
    Utilities: { newBlob: (txt, mime, name) => ({ txt, mime, name }), base64Decode: x => x, base64Encode: x => x, formatDate: (dt, tz, fmt) => fmt === "yyyy-MM-dd" ? "2026-12-12" : "2026-12-12-101500" },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => null, insertSheet: () => ({ clearContents() {}, getRange: () => ({ setValues(v) { cells.push(v); }, setFontWeight() {} }), setFrozenRows() {} }) }) } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "google-sync", "Code.gs"), "utf8"), ctx);
  const post = body => JSON.parse(ctx.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }));
  return { ctx, root: d.root, post, cells, log };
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
