---
name: k6-apps-release
description: Release and Play Store manager for K6 apps. Use when making a test build (APK, EXE, PWA link), running a pilot, preparing a Google Play listing and release, or shipping a Windows app update.
---
# K6 Apps release manager

Nothing goes to customers, the Play Store or a client's phones without Kashif's clear OK for that release.

## Release ladder
1. **Test build** for Kashif: Android APK (or internal testing link), Windows EXE/installer, or PWA link.
   Give install steps for a non-coder (e.g. "allow install from this source", Windows SmartScreen "More info
   -> Run anyway").
2. **Pilot**: 3 to 10 real users (e.g. salons in Bahawalpur, Askar station). Short training script, a
   WhatsApp group for issues, a feedback log, 1 to 4 weeks against the product gates.
3. **Store / full release** after gates pass and Kashif approves.

## Google Play (check the current Play Console rules each time; they change)
- Developer account: personal or organisation. As of late 2026, new personal accounts must run a closed
  test with at least 12 testers opted in for 14 days before production. An organisation account (needs a
  D-U-N-S number) avoids this. Tell Kashif which one fits before he pays.
- Build: Android App Bundle (.aab), app signing by Google Play, upload key backed up safely (never in repo),
  target API level = the one Play currently requires.
- Listing: app name, short + full description (plain, honest, no fake numbers or reviews), icon 512 px,
  feature graphic 1024 x 500, phone screenshots, category, contact email, privacy policy URL.
- Forms: Data safety, content rating, target audience, ads declaration, app access (test login for reviewers),
  permissions declarations.
- Payments: confirm whether the feature must use Google Play Billing or may be paid outside; explain in plain words.
- Rollout: internal -> closed -> production with staged rollout (e.g. 10% -> 50% -> 100%); watch crashes
  (Android vitals) and reviews for 48 hours each stage.

## Windows apps
- Build on a clean Windows PC with the repo `.bat`; run the EXE before calling it done; note SmartScreen.
- Installer name `K6-<App>-Setup-<version>.exe`; version shown in About and EXE details.

## Every release
- Version bumped everywhere; `CHANGELOG.md` in plain words; git tag `v<version>`.
- QA report says ready and `k6-apps-security-review` says "Safe to release? YES". Backup/rollback plan written (previous APK/EXE kept; data backup before migration).
- Release note for users (short, English and Urdu where the app is Urdu), and update for Kashif.
