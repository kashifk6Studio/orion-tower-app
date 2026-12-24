# Changelog

One entry per version. Newest first. The version here must match `APP_VERSION` in index.html, `VERSION` in sw.js and package.json.

## 1.2.0 (24 Dec 2026)
New: app lock (approved design "Tower lights")
- A 6-number PIN, and the fingerprint or Windows Hello where the device supports it. Set up on each device; it can be turned off in More with the PIN.
- All records, photos, documents and the sync key saved on the device are scrambled (AES-256). New copies are opened again and compared before the plain ones are replaced. If anything fails, the old records stay as they were.
- It locks when the app is closed, 1, 5 or 15 minutes after the app is left (your choice, 1 at first), and after 15 minutes without a touch. An open form is kept.
- Wrong PIN: a wait after every 5 wrong tries (1, 5, then 15 minutes). Nothing is ever deleted because of wrong tries.
- Forgot PIN: fingerprint, sync key from your Google script, or the recovery code (when Google sync is off). Last choice: empty the device and connect to Google again.
- Lost a phone: "Change sync key" in More, with a check that Google has the new key.
New: payments by message (Google script version 4)
- A payment Kashif tells Claude about, and approves, can be added while the PC is off. The script checks a small file in Drive "Orion Tower App / New entries" every 5 minutes and at each sync, adds it one time only, and refuses anything unclear. Works with app 1.1.0 too.
Changed
- A call to Google that gets no answer stops after 2 minutes.

## 1.1.1 (23 Dec 2026)
Security
- Google script (google-sync/Code.gs, version 3): opening a photo or document now works only for files inside "Orion Tower App / Photos and documents". Before, a device with the sync key could ask for any file in the Drive by its id.
- The sync key is no longer written in the script. It is saved in Script Properties as ORION_KEY. A wrong paste of the code can no longer show it.
- Technical error details stay in the script's own log. The app shows a simple message.
- Text that starts like a formula is saved in the Google Sheet as plain text.
- The page only runs its own code and only talks to Google (Content-Security-Policy). After any change to a script inside index.html, run `npm run csp`.
- The security scan now also stops a sync key written in Code.gs.
(The script changes take effect only after the script is pasted into Apps Script again and redeployed.)

## 1.1.0 (22 Dec 2026)
Fixed
- Marking an agreement "Ended" no longer hides its unpaid months. They stay in the Late list, Monthly dues, the Home card and the reports until they are paid or covered by a discount. The month it is marked Ended is taken as the last rent month; later months are not charged.
- A payment for an ended agreement with money pending can be recorded. Before, "+ Payment" could open on a different outlet.
- Extra rent paid in one month now counts toward the following months, from the first tracked month. It shows as "advance" in Monthly dues, the rent report and the rent slip. Discounts never create extra. Extra service charges are not carried.
- The payment form counts advance rent, so it no longer says "Rent short" for a month the advance covers.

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
