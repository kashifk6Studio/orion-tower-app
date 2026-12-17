# K6 Apps software team skills: how to install

13 skills. Start word for Claude: "use the k6-apps-software-team skill".

| Skill | What it does |
|---|---|
| k6-apps-software-team | Start here: runs the team in order, team rules |
| k6-apps-product-manager | Idea -> users, MVP, "done when", gates |
| k6-apps-architect | Checks design before code: base kit, data, security, monthly cost, Play Store fit |
| k6-apps-ui-ux | Senior app designer: K6 design tokens, screen recipes (Today, lists, forms, voice confirm card, receipts), Urdu/RTL rules, 40-point scored critique with before/after screenshots |
| k6-apps-developer | Coding rules for Flutter / PWA + Apps Script / Electron, tests |
| k6-apps-product-sense | Think it through first: 5 real moments, same control = same behaviour, no money defaults, no dead ends |
| k6-apps-qa | Honest PASS / FAIL / NOT TESTED report, offline + voice + roles tests |
| k6-apps-security-review | Before every release: code review, security review, owner vs staff access, package audit, secrets + private data scan (also git history), backups. Plain PASS/FAIL. No check promises 100% |
| k6-apps-business-analyst | Writes the client's real work and money flow as a Business Rules sheet the client confirms |
| k6-apps-money-safety | Payments and accounting: whole rupees, append-only ledger, no double payments, refunds only to the same account, daily match, tax, tests |
| k6-apps-risk-audit | Start of every task: risk level + "extra skill/plugin needed?"; pre-release audit report (9 areas, expected bugs + fix methods); after-launch bug log |
| k6-apps-release | APK/EXE test builds, pilot, Google Play listing and rollout |
| k6-apps-sales-support | Demo script, pitch, onboarding, WhatsApp support replies, feedback log |

Official skill added 11 Dec 2026: `frontend-design` (github.com/anthropics/skills, commit in its SOURCE.txt), used by the UI/UX designer first.

Hub-only skill (11 Dec 2026): `k6-ai-scout` (lives in k6-software-hub only, not in app repos). On request (or weekly only if Kashif approves): what is new in AI and Claude skills for K6 apps and design work, what each app misses, 3-5 suggestions. Suggestions only, never installs or changes anything.

## Way 1 (recommended): put them inside each app repo
1. Download `K6_Apps_Skills_Pack.zip` from this project's files.
2. Open the K6 Apps Studio project and upload the zip to that project's files.
3. In a thread there, paste:
   "Copy the K6 Apps skills from K6_Apps_Skills_Pack.zip into `.claude/skills/` of the repo we are working on,
   add one line to its CLAUDE.md: 'For any change, start with the k6-apps-software-team skill', and open a PR.
   Do the same for every new app repo and for k6-base-kit."
4. Merge the PR when you are happy. From then on Claude uses the team in that repo automatically.

## Way 2: add them to your Claude account (works in every project)
1. Open claude.ai, then Settings, then Skills (under Capabilities / Customize).
2. Tap "Upload skill" and choose one zip from `single-skill-zips/`. Repeat for all 9.
3. Make sure each one is switched on.
