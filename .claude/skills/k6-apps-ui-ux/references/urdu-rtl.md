# Urdu and RTL design rules

## Fonts
- **Noto Nastaliq Urdu**: headings, short labels, names; beautiful but tall. Line height 1.8 to 2.0,
  extra top/bottom padding in buttons and chips so dots are never clipped.
- **Noto Naskh Arabic** (or Noto Sans Arabic): dense tables, forms, number-heavy screens (Askar reports).
  Line height 1.6.
- Urdu size = English size + 2 (body 18, labels 15, minimum 14). Bundle fonts in the app (offline).
- Do not use bold Nastaliq for long text; use size and colour for hierarchy.

## RTL layout
- Flutter: `Directionality` from locale, use `EdgeInsetsDirectional`, `AlignmentDirectional`,
  `start/end` (never left/right). Web: `dir="rtl"`, CSS logical properties (`margin-inline-start`).
- Mirror: navigation order, back arrow, progress direction, list chevrons, swipe directions, sliders.
- Do NOT mirror: media play icons, clocks, phone numbers, charts' time axis (keep left-to-right time in
  numbers-heavy charts and label clearly), logos, checkmarks.
- Numbers stay LTR inside RTL text (wrap in an LTR span / `Directionality(ltr)` for amounts like
  Rs 12,500 and phone numbers 0300-1234567).

## Numbers and text
- Western digits (0-9) by default (matches printed reports and banks); Urdu digits only if the client asks.
- Currency "Rs 12,500" (English) / "12,500 روپے" (Urdu), commas every 3 digits; litres "1,234.50 L".
- Dates: 10 Dec 2026 or 10-12-26 (match the client's paper format); 12-hour time with صبح/شام in Urdu UI.
- Mixed names (English brand + Urdu) allowed; test truncation in both directions.
- Roman Urdu only where the users type that way (salon owners often do); keep one language per screen.
- Translation keys in ARB/JSON; a native Urdu speaker checks every new string before release.

## Test
Every screen screenshot in English (LTR) and Urdu (RTL) at 360 px wide and at 130% font size.
