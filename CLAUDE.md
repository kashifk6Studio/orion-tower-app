# Orion Tower Manager (internal K6 tool)
Part of K6 Apps Studio. Owner: Kashif (not a coder; simple English, exact steps).
Building, rent, service charge and lift manager for The Orion Tower plaza, Bahawalpur. Version: see CHANGELOG.md.

## Read first
- K6 Apps Studio project files: 00-hub/K6_App_Register.md, 00-hub/K6_Feature_Register.md, 00-hub/K6_ENGINEERING_RULES.md, and the orion/ files (ORION_APP_NOTES.md, ORION_AUDIT_2026-12-11.md).
- For any change, start with the k6-apps-software-team skill (.claude/skills/).

## Stack
- One-page web app (PWA): index.html (all screens and logic), sw.js (offline cache), manifest.webmanifest, icons/. Published by GitHub Pages from main: https://kashifk6studio.github.io/orion-tower-app/
- Data lives in each device's browser (IndexedDB). Optional Google sync: google-sync/Code.gs is pasted by Kashif into Apps Script in his own Google account (Sheet + Drive folder "Orion Tower App"). The sync key is made on the device, never in the repo.
- Run: open index.html through any local web server (for example `npx serve .`), then open the address shown.
- Test: `npm install` once, then `npm test` (Node test runner + Playwright; fake Google, made-up data).
- Build: none. A merge to main goes live on GitHub Pages, so merge only with Kashif's OK.

## Rules for this app
- Screens in English. Single user (Kashif) for now; staff roles later.
- THIS REPO IS PUBLIC. Never put keys, sync keys, tenant, owner, outlet or payment data, phone numbers, CNICs or rents in code, tests, screenshots or commits. Tests use made-up names ("Test Owner A", "Demo Outlet A").
- Version: bump `APP_VERSION` in index.html, `VERSION` in sw.js ("orion-vX.Y.Z"), package.json and CHANGELOG.md together (the tests check this). A new sw.js version makes phones load the update.
- Reset and Restore must never send data to Google (they turn sync off first). Keep the tests for this.
- Changing google-sync/Code.gs only takes effect after Kashif pastes it into Apps Script and redeploys: always give him those steps.
- App lock (from 1.2.0): records in IndexedDB are encrypted when the lock is on. Read and write them only through `Store.get` / `Store.set`, never directly. Keep `tests/lock.test.js` passing. A lock screen must never seed, clear or overwrite records.
- After any change to a script inside index.html run `npm run csp`.
- Money: whole rupees. Do not change rent, renewal or service charge formulas without tests and Kashif's OK.
- Screens that look different need a mock-up and Kashif's approval first.
- Keys never in code; client data never in the repo.
- Branch + pull request for every change; never push to main; merge only with Kashif's OK.
- After any new or upgraded feature: update the Feature Register and remind Kashif which other apps need it.
