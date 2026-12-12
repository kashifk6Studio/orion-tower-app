// Tests for google-sync/Code.gs with a fake Google Drive (no real Google account). Run: npm test
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function fakeDrive() {
  const mkFolder = name => ({ name, folders: [], files: [],
    getFoldersByName(n) { const f = this.folders.filter(x => x.name === n); return it(f); },
    createFolder(n) { const f = mkFolder(n); this.folders.push(f); return f; },
    getFilesByName(n) { return it(this.files.filter(x => x.name === n && !x.trashed)); },
    createFile(n, txt) { const f = mkFile(n, typeof txt === "string" ? txt : ""); this.files.push(f); return f; } });
  const mkFile = (name, txt) => ({ name, txt, trashed: false, setContent(t) { this.txt = t; }, getBlob() { const s = this; return { getDataAsString: () => s.txt }; }, getLastUpdated: () => new Date(), setTrashed(v) { this.trashed = v; } });
  const it = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const root = mkFolder("root");
  return { root, DriveApp: { getRootFolder: () => root } };
}

function load() {
  const d = fakeDrive();
  const ctx = { DriveApp: d.DriveApp, JSON, Object, Array, Math, String, Date,
    Utilities: { formatDate: (dt, tz, fmt) => fmt === "yyyy-MM-dd" ? "2026-12-12" : "2026-12-12-101500" },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => null, insertSheet: () => ({ clearContents() {}, getRange: () => ({ setValues() {}, setFontWeight() {} }), setFrozenRows() {} }) }) } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "google-sync", "Code.gs"), "utf8"), ctx);
  return { ctx, root: d.root };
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
