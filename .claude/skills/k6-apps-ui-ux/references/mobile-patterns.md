# Screen recipes (Android first, works in Flutter and PWA)

## App frame
Top: title (left in LTR / right in RTL), 1 to 2 icon actions max. Bottom nav (max 4): e.g. Salon App = Today,
Bookings, Clients, More; Askar station = Today, Report, Tanks, More. Offline/sync chip under the top bar
when relevant.

## 1. Today (home)
1. Greeting + date (small, muted).
2. Hero card: the one number that matters today (cash in hand, bookings today, report status) in `display`.
3. "Needs action" list: red dot items only when action is needed (overdue balance, unverified report).
4. Next items timeline (next 3 appointments / tasks).
5. One main action at the bottom (orange): "+ New booking" / "Snap today's report".

## 2. List
Search on top (sticky), filter chips under it (max 4 visible, "More" for the rest). Rows: avatar/initial or
icon, title (name), subtitle (service/date), trailing amount or status chip. Swipe actions only as a shortcut,
never the only way. Group by date with sticky headers. Pull to refresh. Long lists: lazy load.

## 3. Detail
Header card with key facts and the balance; actions row (Call, WhatsApp, Edit) as icon+label buttons;
history list below; destructive actions at the bottom in a menu, with confirm + undo.

## 4. Form
One column, labels above fields (never placeholder-only), smart defaults (today's date, last used service),
numeric keypad for amounts, phone fields with +92 format help, inline errors under the field in plain words,
main button fixed at the bottom, keyboard never hides it. Split long forms into 2 to 3 steps with a progress line.

## 5. Voice entry + confirmation card (core K6 pattern)
1. Big round mic button (72 dp) at bottom centre; press-and-hold or tap-to-talk; "Listening..." with pulse
   and live text.
2. Bottom sheet "I understood:" with each field on its own row (Client, Service, Time, Amount, Advance),
   amounts in big digits, low-confidence fields highlighted `warning-soft` with a pencil icon.
3. Buttons: Yes, save (orange, full width) / Edit / Cancel. Nothing is saved before Yes.
4. Success: small tick animation + "Saved. Send WhatsApp?" (one tap opens WhatsApp with text ready).

## 6. Receipt / report preview
Looks like paper: white card, logo top, clear table, totals bold, footer "developed by K6 Studio" (client apps).
Actions: Share PDF, WhatsApp, Print. Askar: preview must match the printed daily report layout.

## 7. Reports and charts
Few charts: a bar for daily totals, a line for trend; label values directly; one highlight colour (brand), rest grey.
Always a table/number version too. Date range chips: Today, 7 days, This month, Custom.

## 8. Settings / More
Grouped list: Business profile, Staff and roles, Plans and billing, Language, Backup, Help (WhatsApp K6), About.

## States (design every one)
- **Empty**: simple line icon + one sentence + the action ("No bookings today. Tap + to add one.").
- **Loading**: skeleton rows in `line` colour; never a blank screen; spinner only for under 1 second waits.
- **Error**: what happened + how to fix + retry button ("Could not save. Check internet and tap Retry.
  Your entry is kept.").
- **Offline**: thin chip "Offline - saved on phone, will sync"; never block work.
- **Success**: short toast/snackbar with Undo for deletes.
- **Permissions**: explain why before the system popup (mic, camera).
- **Long text / big font**: names wrap to 2 lines, layout survives 130% font size.

## Onboarding
Max 3 screens or none: business name + logo, language, first item (service list / nozzles). Sample data
clearly marked and easy to clear.
