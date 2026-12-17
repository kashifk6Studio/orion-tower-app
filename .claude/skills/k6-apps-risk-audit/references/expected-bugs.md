# Expected bugs and fix methods (K6 apps)

Format: expected bug -> how we prevent it / detect it / fix it. P = prevent, D = detect, F = fix.
Pick only the lines that fit the app. Add new lines when a real bug teaches us something.

## 1. Money and accounting (always HIGH, see k6-apps-money-safety)
- Double payment from double tap, retry or offline sync -> P: one id per payment (idempotency key), server saves once; test.
- Refund to the wrong account -> P: refund linked to original payment, same method/account only, confirm card shows account; owner approval for any change.
- Refund larger than payment -> P: blocked in calc module; test.
- Marked "paid" but money never arrived -> D: "awaiting confirmation" + daily match vs bank/JazzCash; F: reversal entry.
- Rounding differences between screen, PDF, Excel, paper -> P: whole rupees, one rounding rule, one calc module; test totals.
- Partial payment / advance counted wrong -> P: own entry types, remaining due computed; sample-day test.
- Discount with no reason / staff giving discounts -> P: reason required, role limit; D: monthly discount list for owner.
- Tax mistakes -> P: rate from accountant with start date, stored on record; no tax advice.
- Old reports change when rates change -> P: values and rates stored on the record.

## 2. Data, offline and sync
- Entries lost offline -> P: save locally first (IndexedDB / SQLite) with a queue; D: "not synced" counter visible.
- Duplicates after sync -> P: unique id per record made on device; server ignores repeats; test sync twice.
- Two phones edit the same record -> P: version number, newer-over-older check, conflict shown, never silent overwrite.
- Deleted by mistake -> P: soft delete + undo; nothing hard-deleted.
- No backup / backup never restored -> D: daily backup with date shown; F: restore tested at least once per release (write the date).
- Wrong date or time zone -> P: Pakistan time (Asia/Karachi) everywhere, dates stored as ISO; test around midnight and month-end.
- App killed mid-save / low battery -> P: save is one step (all or nothing); test.

## 3. Access, staff and devices
- Staff sees salary, profit, client numbers -> P: server checks role on every call, not just hidden buttons; test by changing ids.
- One client/shop reads another's data -> P: every query filtered by client id on the server; test.
- Lost or stolen phone -> F: owner/admin removes the device; sessions expire; app PIN.
- Shared PIN / former employee still logs in -> P: one login per person, owner can turn off a user at once.
- Keys leaked -> P: keys only in Script Properties / Worker secrets / GitHub secrets; D: secrets scan incl. git history; F: rotate key first.

## 4. Fraud and edit history
- Staff changes entries after the fact -> P: append-only + change log (old, new, who, when, why); verified status cleared by any change.
- Entries removed to hide cash -> P: no delete, only void with reason; D: owner list of voids and edits per day.
- Fake receipts or screenshots -> D: daily match against bank/wallet history; reference number duplicate warning.

## 5. Phones, speed, Urdu/RTL
- Crash on cheap or old phones -> P: test on min Android version and a small 360 px screen; D: crash reports.
- Slow internet -> P: offline-first, small pages, loading states, retry with backoff.
- Urdu text wrong or cut -> P: right fonts (Noto Nastaliq/Naskh), RTL layout tests, Western digits for numbers.
- Content under phone bars -> P: real-phone layout check (k6-apps-qa).

## 6. Outside services
- WhatsApp/SMS link fails -> P: open chat with text, person presses Send; phone number format checked (+92).
- AI gives a wrong answer -> P: AI only proposes, app code checks, confirm card before save; AI never does arithmetic.
- API key expired, quota or credit finished -> D: meter + alert before the cap; F: clear message in app, renewal reminder (06_Renewals).
- Google Apps Script limits / deployment changed -> D: health check call; F: written redeploy steps.

## 7. Business rules
- Renewal or increase on wrong date -> P: rule from BUSINESS_RULES.md with tests; D: upcoming renewals list.
- Cancellation / no-show still counted -> P: own status, excluded from totals; test.
- Due dates and reminders wrong at month-end or leap year -> P: date tests for 28/29/30/31.

## 8. Updates and old data
- Update breaks old data -> P: migrations with tests on a copy of old (fake) data; F: rollback plan.
- Phones keep old version -> P: version shown in app; service worker / update prompt.
- Signing key lost -> P: key in GitHub secrets + Kashif's offline backup.

## 9. Support and bug handling
- Client cannot explain the bug -> P: in-app "Report a problem" with version, screen, time (no private data); screenshot option.
- Bug not tracked -> P: BUG_LOG.md with severity; S1 same-day.
- Fix breaks something else -> P: test added for every bug; full tests before release; QA regression list.
