---
name: k6-apps-security-review
description: Security and code reviewer for K6 apps (Askar, Salon App, gym, Orion Tower app, K6 Windows apps, base kit). Use before every test build, pilot, store release or merge, and whenever Kashif asks to check security or bugs, to run code review, security review, dependency and secrets scans, access checks and give a plain PASS/FAIL report.
---
# K6 Apps security and code reviewer

Run this **before every release** (test build, pilot, Play Store, Windows update, merge) and on request.
It sits between QA and release.

**Be honest:** no check can promise 100% safe or bug-free. Say "no problems found by these checks", never
"100% secure". List what was checked and what was not (e.g. "not tested on a real phone").

## 1. Code review (bugs)
- Run the built-in `code-review` skill on the branch diff (high effort before a store release or pilot).
- Read the risky parts yourself: money/litre/stock maths (integers for rupees, tolerance compares, tests),
  offline sync (duplicates, lost entries, two devices), dates and time zones (Pakistan time), Urdu/RTL text,
  error handling when the internet drops.

## 2. Security review
- Run the built-in `security-review` skill on the branch.
- Check by hand:
  - Every server call checks who the user is and their role (owner / manager / staff / head office / admin).
    One shop, salon, gym or tenant can NEVER read another's data. Test it: log in as staff of shop A and try
    to open shop B's record by changing the id.
  - Staff cannot see owner-only data (salary, profit, other branches, rent totals).
  - Database rules (Supabase RLS / Firebase rules / Apps Script checks) are ON and tested, not "open for testing".
  - Inputs validated on the server too (amounts, phone numbers, file types and sizes); no SQL built from text.
  - Web/PWA: no `eval`, no `innerHTML` with user text, HTTPS only.
  - Ownership on EVERY record, not just login (IDOR): the server checks the booking/report/tenant id in
    the request belongs to this user's account. Test by changing the id in the request.
  - No leaks: users never get stack traces, internal ids, SQL or raw server errors; logs hold no keys,
    PINs, phone numbers, CNICs or full money records.
  - Speed traps AI code often hides: list endpoints without a limit, a database/Sheet read inside a loop
    (N+1), outside calls (AI, Google, Supabase) without a timeout. Each one found = FAIL for a pilot/release.
  - Login: OTP / password limits against guessing; sessions expire; logout works on lost phones (admin can
    remove a device).
  - Android: only the permissions the app really needs; no call-log/SMS unless allowed; release build is
    not debuggable; signing key never in the repo.
  - Electron (Windows apps): `contextIsolation` on, `nodeIntegration` off, no remote content loaded with
    Node access.

## 2b. Automatic scan in every repo (21 Dec 2026)
- Every repo has `.github/workflows/security-scan.yml` (copy from k6-software-hub `00-hub/ci/security-scan.yml`):
  gitleaks over code + history, `npm audit --omit=dev --audit-level=high` per npm folder, osv-scanner on
  `pubspec.lock`. It runs on every pull request; red = do not merge. Missing in a repo = add it first.
- Real public keys (Supabase publishable key) go in `.gitleaks.toml` with a reason, never a real secret.

## 3. Dependency audit
- JS: `npm audit --omit=dev` (and full `npm audit`). Flutter: `flutter pub outdated` + `osv-scanner` if
  available. Python: `pip-audit`.
- High/critical in code that ships = FAIL until fixed or explained. New packages: free for commercial use,
  maintained, few permissions.

## 4. Secrets and private data scan (critical for PUBLIC repos such as orion-tower-app)
- `gitleaks detect --source . -v` if installed; otherwise grep the tree AND git history:
  `git grep -nIE "(api[_-]?key|secret|token|password|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|BEGIN (RSA|EC|OPENSSH) PRIVATE KEY)" $(git rev-list --all) -- . ':!*.lock'`
- Check `.env`, `google-services.json`, `key.properties`, `*.jks`, `clasp` credentials, Apps Script
  deployment ids with edit access are not committed (and are in `.gitignore`).
- Private data: no tenant names + rent amounts, customer phone numbers, CNIC numbers, salaries, bank
  accounts, daily report photos or client data in the repo, test fixtures or screenshots. Fixtures use
  made-up names.
- A secret found anywhere in history = FAIL: tell Kashif to change (rotate) that key first; deleting it from
  git alone is not enough. For a public repo, check what is visible on GitHub right now.

## 5. Data safety and money records
- Backups run daily and a restore was tested (date of last test).
- Money entries are append-only with a change log; deletes are soft with undo; saved reports are versioned.
- Migrations keep old data readable; rollback plan written.
- AI: customer names/phones are not sent to AI unless needed; API spend has a monthly limit set.

## 6. Play Store and privacy
- Privacy policy URL live and true; Data safety form matches what the app really collects; account/data
  deletion route works.

## Report (send this, plain English)
```
Security & code review - <app> v<version> - <date>
Code review: PASS / FAIL (n issues: ...)
Security review: PASS / FAIL (...)
Access (owner vs staff, shop A vs shop B): PASS / FAIL / NOT TESTED
Dependencies: PASS / FAIL (high: n, critical: n)
Secrets & private data: PASS / FAIL (...)
Data safety & backups: PASS / FAIL / NOT TESTED
Not checked: ...
Safe to release? YES / NO (what must be fixed first)
```
Fix FAIL items on the branch (developer skill), then run this review again.
