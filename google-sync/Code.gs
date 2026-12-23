// Orion Tower Manager: Google Drive and Sheets sync
// Paste all of this into Extensions > Apps Script of your "Orion Tower Data" Google Sheet.
// The sync key is NOT written here. Save it in Project Settings (gear icon) > Script Properties:
//   Property: ORION_KEY     Value: the sync key shown in the app (More > Google Drive and Sheets)
// Then Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.

const FOLDER = "Orion Tower App";
const FILES_FOLDER = "Photos and documents";

function doGet() { return out({ ok: true, app: "orion-sync", version: 3 }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: "bad request" }); }
  const key = (PropertiesService.getScriptProperties().getProperty("ORION_KEY") || "").trim();
  if (!key || !req || req.key !== key) return out({ ok: false, error: "wrong key" });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return out({ ok: false, error: "busy" });
  try {
    if (req.action === "pull") return out(pull());
    if (req.action === "push") return out(push(req));
    if (req.action === "putFile") return out(putFile(req));
    if (req.action === "getFile") return out(getFile(req));
    return out({ ok: false, error: "unknown action" });
  } catch (err) {
    // Details stay in your own log (Apps Script > Executions). The caller gets only a simple message.
    console.error(err);
    return out({ ok: false, error: "script error" });
  } finally {
    lock.releaseLock();
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function folder(name, parent) {
  const p = parent || DriveApp.getRootFolder();
  const it = p.getFoldersByName(name);
  return it.hasNext() ? it.next() : p.createFolder(name);
}

function dataFile() {
  const it = folder(FOLDER).getFilesByName("orion-data.json");
  return it.hasNext() ? it.next() : null;
}

function pull() {
  const f = dataFile();
  if (!f) return { ok: true, data: null };
  return { ok: true, data: JSON.parse(f.getBlob().getDataAsString()), savedAt: f.getLastUpdated().toISOString() };
}

// Counts records so a push that removes records can be noticed.
function countRecords(d) {
  if (!d) return 0;
  let n = 0;
  Object.keys(d).forEach(function (k) { if (k !== "units" && Array.isArray(d[k])) n += d[k].length; });
  return n;
}

function push(req) {
  const root = folder(FOLDER);
  const txt = JSON.stringify(req.data);
  const f = dataFile();
  const stamp = Utilities.formatDate(new Date(), "Asia/Karachi", "yyyy-MM-dd-HHmmss");
  if (f) {
    // Safety copy: if this push has fewer records than the Google copy, keep the old copy first (never overwritten).
    const oldTxt = f.getBlob().getDataAsString();
    let oldData = null;
    try { oldData = JSON.parse(oldTxt); } catch (err) {}
    if (countRecords(req.data) < countRecords(oldData)) {
      folder("Safety copies", root).createFile("orion-before-" + stamp + ".json", oldTxt, "application/json");
    }
    f.setContent(txt);
  } else root.createFile("orion-data.json", txt, "application/json");
  // One backup per day in "Daily backups": the first save of the day is kept and never overwritten.
  const day = stamp.slice(0, 10);
  const b = folder("Daily backups", root);
  if (!b.getFilesByName("orion-" + day + ".json").hasNext()) b.createFile("orion-" + day + ".json", txt, "application/json");
  if (req.tables) writeTables(req.tables);
  return { ok: true, savedAt: new Date().toISOString() };
}

function writeTables(tables) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(tables).forEach(function (name) {
    const rows = tables[name];
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.clearContents();
    if (!rows || !rows.length) return;
    const w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    const norm = rows.map(function (r) { const a = r.map(plainCell); while (a.length < w) a.push(""); return a; });
    sh.getRange(1, 1, norm.length, w).setValues(norm);
    sh.getRange(1, 1, 1, w).setFontWeight("bold");
    sh.setFrozenRows(1);
  });
}

// Typed text that starts like a formula (= + - @) is stored as plain text, so the Sheet never runs it.
function plainCell(v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }

function filesFolder() { return folder(FILES_FOLDER, folder(FOLDER)); }

function putFile(req) {
  const f = filesFolder();
  const old = f.getFilesByName(req.name);
  while (old.hasNext()) old.next().setTrashed(true);
  const blob = Utilities.newBlob(Utilities.base64Decode(req.base64), req.mime || "application/octet-stream", req.name);
  const file = f.createFile(blob);
  return { ok: true, fileId: file.getId() };
}

// Opens only files that sit in Orion Tower App > Photos and documents. Any other file in the Drive is refused.
function getFile(req) {
  const allowed = filesFolder().getId();
  let file = null;
  try { file = DriveApp.getFileById(String(req.fileId || "")); } catch (err) {}
  let ok = false;
  if (file) { const parents = file.getParents(); while (parents.hasNext()) if (parents.next().getId() === allowed) ok = true; }
  if (!ok) return { ok: false, error: "file not found" };
  const b = file.getBlob();
  return { ok: true, mime: b.getContentType(), base64: Utilities.base64Encode(b.getBytes()) };
}
