// Orion Tower Manager: Google Drive and Sheets sync
// Paste all of this into Extensions > Apps Script of your "Orion Tower Data" Google Sheet.
// The sync key is NOT written here. Save it in Project Settings (gear icon) > Script Properties:
//   Property: ORION_KEY     Value: the sync key shown in the app (More > Google Drive and Sheets)
// Then Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
// To let Claude add payments from a message (PC off): choose setUpEntries at the top and tap Run, one time.

const FOLDER = "Orion Tower App";
const FILES_FOLDER = "Photos and documents";

function doGet() { return out({ ok: true, app: "orion-sync", version: 4 }); }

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
  try { readEntries(); } catch (err) { console.error(err); } // a problem with a new entry never stops the sync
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
  const f = dataFile();
  keepEntries(f, req.data);
  const txt = JSON.stringify(req.data);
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

// ---------- Payments sent by message ----------
// Kashif tells Claude about a payment and approves it. Claude then puts one small file in "Orion Tower App / New entries".
// Every 5 minutes, and at each sync, this script checks the file and adds the payment one time only.
// The file then moves to "Saved" or "Not saved", with the reason written inside it.

const ENTRIES_FOLDER = "New entries";

// Run this one time from the editor.
function setUpEntries() {
  const box = folder(ENTRIES_FOLDER, folder(FOLDER));
  folder("Saved", box); folder("Not saved", box);
  const have = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "checkEntries"; });
  if (!have) ScriptApp.newTrigger("checkEntries").timeBased().everyMinutes(5).create();
}

function checkEntries() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return; // the next run does it
  try { readEntries(); } finally { lock.releaseLock(); }
}

// Always called while the script lock is held.
function readEntries() {
  const box = folder(ENTRIES_FOLDER, folder(FOLDER)), it = box.getFiles(), files = [];
  while (it.hasNext() && files.length < 20) files.push(it.next());
  files.forEach(function (file) {
    let note = null, why = "";
    try { if (file.getSize() <= 5000) note = JSON.parse(file.getBlob().getDataAsString()); } catch (err) {}
    if (!note || typeof note !== "object") why = "The file could not be read.";
    else {
      const f = dataFile();
      if (!f) return; // no records yet: leave the entry where it is
      const data = JSON.parse(f.getBlob().getDataAsString());
      why = note.action === "cancel" ? cancelEntry(data, note) : addEntry(data, note);
      if (!why) {
        f.setContent(JSON.stringify(data));
        // Read it back before calling it saved.
        const back = JSON.parse(dataFile().getBlob().getDataAsString());
        const found = back.payments.some(function (p) { return p.id === entryId(note); });
        if (found === (note.action === "cancel")) throw new Error("entry was not written");
      }
      if (why === "already") why = "";
    }
    file.setContent(JSON.stringify({ result: why ? "NOT SAVED: " + why : "SAVED", at: new Date().toISOString(), entry: note }));
    file.moveTo(folder(why ? "Not saved" : "Saved", box));
  });
}

function entryId(note) { return "pay_msg_" + note.id; }

// Adds one payment to the records. Returns "" when added, "already" when it was added before, or the reason it was refused.
// The checks are the same as in the app's payment form.
function addEntry(data, n) {
  if (n.action !== "add") return "Unknown action.";
  if (!/^[a-z0-9-]{6,40}$/.test(String(n.id))) return "The entry has no proper id.";
  const id = entryId(n);
  data.payments = data.payments || [];
  if ((data.deleted || {})[id] || data.payments.some(function (p) { return p.id === id; })) return "already";
  const byId = function (list, x) { return (list || []).filter(function (r) { return r.id === x; })[0]; };
  const a = byId(data.agreements, n.agreementId);
  if (!a) return "This agreement is not in the records.";
  const outlet = byId(data.outlets, a.outletId);
  if (!outlet || !n.outlet || outlet.name !== n.outlet) return "The outlet name does not match the agreement.";
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(String(n.month))) return "The month is not clear.";
  const day = new Date(n.date + "T00:00:00Z");
  if (!/^20\d\d-\d\d-\d\d$/.test(String(n.date)) || isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== n.date) return "The date is not clear.";
  if (day.getTime() > Date.now() + 86400000) return "The date is in the future.";
  const m = {};
  const bad = ["rentAmount", "taxAmount", "scAmount", "rentDiscount", "scDiscount"].some(function (k) {
    m[k] = n[k] === undefined ? 0 : n[k];
    return typeof m[k] !== "number" || m[k] < 0 || Math.floor(m[k]) !== m[k] || m[k] > 100000000;
  });
  if (bad) return "Amounts must be whole rupees.";
  if (!(m.rentAmount + m.taxAmount + m.scAmount + m.rentDiscount + m.scDiscount)) return "There is no amount.";
  if (a.scMode !== "separate" && m.scAmount + m.scDiscount) return "This outlet has no separate service charges.";
  if ((m.rentDiscount && !n.rentDiscountReason) || (m.scDiscount && !n.scDiscountReason)) return "A discount needs a reason.";
  const splits = Array.isArray(n.splits) ? n.splits : [];
  let total = 0;
  const badSplit = splits.some(function (x) {
    if (!x || typeof x.amount !== "number" || x.amount <= 0 || Math.floor(x.amount) !== x.amount || !byId(data.accounts, x.accountId)) return true;
    total += x.amount; return false;
  });
  if (badSplit) return "A bank account or its amount is not right.";
  if (total !== m.rentAmount + m.scAmount) return "The bank accounts do not add up to the amount received.";
  const same = data.payments.some(function (p) {
    return p.agreementId === a.id && p.month === n.month && (Number(p.rentAmount) || 0) === m.rentAmount && (Number(p.scAmount) || 0) === m.scAmount && (Number(p.taxAmount) || 0) === m.taxAmount && (Number(p.rentDiscount) || 0) === m.rentDiscount && (Number(p.scDiscount) || 0) === m.scDiscount;
  });
  if (same && n.again !== true) return "The same payment is already in the records.";
  const now = new Date().toISOString(), text = function (v) { return String(v || "").slice(0, 300); };
  // Placed first on purpose: the app then sees a different order, saves again and so refreshes the Google Sheet too.
  data.payments.unshift({ id: id, createdAt: now, hasPhoto: false, agreementId: a.id, outletId: a.outletId, month: n.month, date: n.date,
    rentAmount: m.rentAmount, taxAmount: m.taxAmount, scAmount: m.scAmount,
    rentDiscount: m.rentDiscount, rentDiscountReason: m.rentDiscount ? text(n.rentDiscountReason) : "",
    scDiscount: m.scDiscount, scDiscountReason: m.scDiscount ? text(n.scDiscountReason) : "", note: text(n.note),
    splits: splits.map(function (x) { return { accountId: x.accountId, amount: x.amount, given: false, givenDate: "" }; }), updatedAt: now });
  return "";
}

// Takes back a payment that was added by message. Payments typed in the app are never touched.
function cancelEntry(data, n) {
  const id = entryId(n);
  data.deleted = data.deleted || {};
  if (data.deleted[id]) return "already";
  if (!(data.payments || []).some(function (p) { return p.id === id; })) return "This entry was not found.";
  data.payments = data.payments.filter(function (p) { return p.id !== id; });
  data.payments.reverse(); // a new order makes the app save again, so the Google Sheet is refreshed
  data.deleted[id] = new Date().toISOString();
  return "";
}

// A phone or PC may send its records just after a new entry was added, without knowing it. Keep the entry (and a cancel).
function keepEntries(f, sent) {
  if (!f || !sent || !Array.isArray(sent.payments)) return;
  let old = null;
  try { old = JSON.parse(f.getBlob().getDataAsString()); } catch (err) { return; }
  const mine = function (id) { return String(id).indexOf("pay_msg_") === 0; };
  sent.deleted = sent.deleted || {};
  Object.keys(old.deleted || {}).filter(mine).forEach(function (id) { if (!sent.deleted[id]) sent.deleted[id] = old.deleted[id]; });
  sent.payments = sent.payments.filter(function (p) { return !mine(p.id) || !sent.deleted[p.id] || p.updatedAt > sent.deleted[p.id]; });
  (old.payments || []).forEach(function (p) {
    if (mine(p.id) && !sent.deleted[p.id] && !sent.payments.some(function (x) { return x.id === p.id; })) sent.payments.unshift(p);
  });
}
