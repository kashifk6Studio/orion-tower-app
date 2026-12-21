# Changelog

One entry per version. Newest first. The version here must match `APP_VERSION` in index.html, `VERSION` in sw.js and package.json.

## 1.0.1 (21 Dec 2026)
Fixed
- Home, month collection card: rent covered by advance rent now counts as covered. Before, a month fully paid (with one tenant on advance) showed less than 100%. Each tenant is also counted only up to what is due, so an overpayment by one tenant no longer hides another tenant's unpaid amount.

## 1.0.0 (12 Dec 2026)
First numbered version (before this the app had no version; offline cache was "orion-v13-2026-11-27").

Fixed
- Reset all data and Restore from backup no longer touch Google. If Google sync is on, the app turns it off first, stops any sync that is running, and does not mark the old records as deleted. Turning sync on again after a reset brings the Google data back.
- Google script (google-sync/Code.gs, version 2): the first daily backup of each day is never overwritten, and if a save would remove records, the old Google copy is kept first in a "Safety copies" folder. (Takes effect only after the script is pasted into Apps Script again and redeployed.)
- Removed real outlet names and shop numbers from the starting list. A fresh start now has the 30 units and no outlets. Form examples use made-up names.

Added
- Version shown in the app: "Orion Tower Manager v1.0.0" at the bottom of More, and under the logo in the PC side menu.
- CLAUDE.md, this CHANGELOG, package.json and automatic tests (npm test).
