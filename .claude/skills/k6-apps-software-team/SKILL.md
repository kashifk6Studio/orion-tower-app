---
name: k6-apps-software-team
description: Start here for any K6 software work (Askar petrol pump app, Salon App, gym app, the K6 Windows apps, the K6 base kit). Runs the K6 software team in order and says which role skill to use.
---
# K6 Apps software team (how work moves)

K6 Studio builds (a) its own apps for Google Play and Windows (Salon App, future gym app, K6 design tools)
and (b) custom apps for client businesses (Askar Petroleum Service). One repo per app, plus a shared
**K6 base kit** (login, subscriptions, admin, Urdu voice, WhatsApp tap-to-send, reports, branding).

## Who you are talking to
- Kashif, founder, MBA, not a coder. Often voice-types in Hindi/Urdu script: reply in simple English,
  short numbered steps, tell him exactly what to click or run on his Windows PC or Android phone.
- Ask before anything that cannot be undone: merging, publishing to Play Store, sending messages to
  customers, deleting data, spending money (API, store fees).

## Step 0 for EVERY task (never skipped, Kashif 17 Dec 2026)
Run Step A of `k6-apps-risk-audit`: set the risk level (HIGH / MEDIUM / LOW) and do the tooling check
"do we need an extra skill, plugin or tool to do this at 100%?". Tell Kashif in one line before building.
Effort follows the risk level: full checks for HIGH, touched areas for MEDIUM, quick check for LOW.

## The team (one role at a time)
| Step | Role skill | Output Kashif sees |
|---|---|---|
| 0 | `k6-apps-risk-audit` (Step A) | Risk level + "extra skill/plugin/tool needed?" |
| 1 | `k6-apps-product-manager` | Goal, users, MVP list, "done when", what waits for later |
| 1b | `k6-apps-business-analyst` | Business Rules sheet: real work + money flow, exceptions, roles (new app, phase or rule change) |
| 2 | `k6-apps-architect` | Design review: base kit reuse, data, security, monthly cost. Waits for OK |
| 3 | `k6-apps-ui-ux` | Screen mock-ups (phone first), Urdu/English text, before full build |
| 4 | `k6-apps-developer` | Code on a branch, small commits, tests |
| 4b | `k6-apps-money-safety` | Any money feature: ledger, no double payment, refunds to same account, daily match, tests |
| 5 | `k6-apps-qa` | Honest test report: PASS / FAIL / NOT TESTED, screenshots, real-device check |
| 6 | `k6-apps-security-review` | Security & code review report: bugs, access, packages, secrets, backups |
| 6b | `k6-apps-risk-audit` (Step C) | Audit report READY / NOT READY (before pilot, client hand-over, store) |
| 7 | `k6-apps-release` | Test build (APK/EXE/PWA link) -> pilot -> Play Store / Windows release after OK |
| 8 | `k6-apps-sales-support` | Store listing text, demo script, onboarding, FAQ, WhatsApp replies, feedback log |

Before steps 3 and 4 AND before any delivery: run `k6-apps-product-sense` (live check of the latest updates, walk 5 real moments, same control =
same behaviour everywhere, no silent money defaults, every request has a route, no dead ends). Never skipped,
also not for small fixes (Kashif, 14 Dec 2026).
After launch: `k6-apps-risk-audit` Step D (crash reports, bug log, test for every bug, "what went wrong" note for S1).
Small bug fixes may skip 1 to 3, never skip QA (5) and the security & code review (6).
No check can promise 100%: reports say what was checked and what was not.

## Team rules
1. One app and one phase at a time. Audit first (no code changes) when opening an app for the first time.
2. Branch + pull request for every change. Never push straight to `main`, never force-push someone's branch.
3. Anything shared by 2+ apps goes into the base kit, not copied (see architect skill).
4. Honest status: never say "works on Windows/Android" until it was run there; write NOT TESTED.
5. Every delivery: what changed, version old -> new, how to test (max 5 steps), open issues, next step.
6. Brand: K6 Orange #E35D34 with black, charcoal, white; official K6 logo files only, never redrawn.
   No prices in public material unless Kashif sets them. Never name Coohom in public. No invented clients,
   stats, reviews or team members. Client apps show the client's brand with a small "developed by K6 Studio".
7. Client data (Askar, salons, gym members) is private: never in repo, screenshots for public use, or logs.
