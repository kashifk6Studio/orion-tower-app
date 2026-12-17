---
name: k6-apps-risk-audit
description: Bug-risk audit for K6 apps. Use at the start of every app task (set the risk level and check if an extra skill, plugin or tool is needed), before every pilot or store release (full audit report with a fix method for each expected bug), and after any serious bug (short what-went-wrong note).
---
# K6 Apps bug-risk audit (the quality brain)

Kashif (17 Dec 2026): work like a world-top software house. Fewest possible bugs, audit reports for
expected problems on the K6 side AND the client side, and the right tools for each job.
Effort only where it is needed. No audit promises 100%: say what was checked and what was not.

## Step A: start of EVERY task (2 minutes, never skipped)
1. **Risk level** (write it in the plan):
   - **HIGH**: money, logins/roles, client or private data, sync/database changes, deleting, AI that
     proposes saves, release to a client or Play Store. -> full audit (Step B) + `k6-apps-money-safety` if money
     + `k6-apps-security-review` at high effort. Fable 5.2 review only after asking Kashif.
   - **MEDIUM**: new screen or flow, new outside service, reports. -> the areas of Step B that the change touches.
   - **LOW**: text, colours, spacing, docs. -> normal QA only, one line in the delivery.
2. **Tooling check: "Do we need anything extra?"** Ask: is there a skill, plugin, package, test tool or
   service that would make this job 100% right? (examples: payments -> money-safety skill; Urdu PDF -> font
   test; Android crashes -> Crashlytics; web errors -> Sentry; phone sizes -> layout test; security ->
   built-in `security-review`). If yes, TELL KASHIF FIRST in one line: what, why, cost, safety.
   Only Anthropic official skills, K6's own skills and well-known maintained tools. Never install community
   skills or plugins without a safety check (many contain hidden harmful instructions): read every file,
   note source + commit in SOURCE.txt, and ask Kashif.
3. If the answer is "nothing extra needed", say so in one line. That is fine.

## Step B: the 9-area audit (HIGH = all, MEDIUM = touched areas)
Full checklist with expected bugs and fix methods: `references/expected-bugs.md`.
1. Money and accounting  2. Data, offline and sync  3. Access, staff and devices  4. Fraud and edit history
5. Phones, speed, Urdu/RTL  6. Outside services (WhatsApp, SMS, AI, Google, API keys, quotas)
7. Business rules (dates, renewals, cancellations)  8. Updates and old data  9. Support and bug handling
For each expected bug: is it PREVENTED (code + test), DETECTED (alert, daily match, log), or only
FIXABLE (undo, restore, admin tool)? HIGH risks need prevented or detected, never "fixable only".

## Step C: audit report (before every pilot, client hand-over or store release)
Use the template `00-hub/K6_AUDIT_REPORT_TEMPLATE.md` (hub repo); save it in the app repo as
`docs/audits/AUDIT_<version>_<date>.md`. Plain English. Verdict: READY / READY WITH NOTES / NOT READY.
Any HIGH item FAIL or NOT TESTED without a reason = NOT READY.

## Step D: after launch (the support loop)
- Crash and error reports on (Crashlytics for Flutter/Android, Sentry free tier or a simple error log
  for PWA/Apps Script), no private data in reports.
- Bug log `docs/BUG_LOG.md`: date, app version, who found it, steps, severity (S1 money/data lost or wrong,
  S2 a feature blocked, S3 annoying, S4 cosmetic), status. S1 = fix first, tell Kashif the same day.
- Every fixed bug gets a test so it never comes back (add it to `docs/QA_CHECKLIST.md`).
- After any S1 bug: a 5-line "what went wrong" note (what happened, who was affected, why, the fix,
  what stops it happening again) and, if the lesson fits other apps, update the right skill and the
  Feature Register, and remind Kashif which other apps need the same fix.
- Client support bots/AI may draft a fix; a person approves before any release (team plan, 15 Dec).
