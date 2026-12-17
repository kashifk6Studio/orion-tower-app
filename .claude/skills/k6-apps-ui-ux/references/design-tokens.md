# K6 design tokens (apps)

Use tokens by name in code (Flutter `ThemeData` + `ThemeExtension`, CSS variables). Never hard-code a colour.

## Colour (light theme, default)
| Token | Value | Use |
|---|---|---|
| `brand` | #E35D34 (K6 Orange) / client colour in client apps | main button, active tab, key highlight |
| `brand-pressed` | #C94C26 | pressed state |
| `brand-text` | #B8441F | small orange text/links (4.5:1 on canvas) |
| `brand-soft` | #FCEBE5 | selected chip, soft highlight background |
| `on-brand` | #FFFFFF | text on brand |
| `ink` | #111111 | main text, big numbers |
| `charcoal` | #2B2B2B | headers, dark surfaces |
| `muted` | #6B6B6B | secondary text, units |
| `faint` | #9A9A9A | disabled text and decorative only (fails 4.5:1, never for info) |
| `line` | #E7E5E2 | dividers, card borders |
| `surface` | #FFFFFF | cards, sheets |
| `canvas` | #F7F6F4 | screen background (warm off-white) |
| `success` | #1B7A43 | paid, verified |
| `warning` | #8A5A12 | due soon (text/icon); fill chips with `warning-soft` |
| `danger` | #C62828 | overdue, loss, delete (never brand orange for errors) |
| `info` | #2F6FB2 | sync, tips |
Each status colour has a `-soft` background (10% tint) for chips/badges. Always add an icon or word too;
never colour alone. Text contrast at least 4.5:1. K6 Orange #E35D34 on white is about 3.6:1, so it passes only
as "large text": main buttons with white bold text 18 px or bigger, hero numbers, icons. Small orange text uses
`brand-text`. (All values above checked with the WCAG formula, Dec 2026.)

Dark theme (optional, owner apps at night): canvas #121212, surface #1C1C1C, ink #F2F2F2, line #2E2E2E,
brand stays #E35D34.

## Type scale (English: Inter or Plus Jakarta Sans; numbers with tabular figures)
| Token | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 34 / 40 | 700 | hero number (today's cash, balance) |
| `title-l` | 24 / 30 | 700 | screen title |
| `title-m` | 18 / 24 | 600 | card title, section |
| `body` | 16 / 24 | 400 | normal text (never smaller for main content) |
| `body-s` | 14 / 20 | 400 | secondary lines |
| `label` | 13 / 16 | 600 | chips, tabs, small caps labels |
| `caption` | 12 / 16 | 500 | timestamps, footnotes (minimum size) |
Urdu sizes: see `urdu-rtl.md` (one step bigger, taller line height).

## Spacing (4-point grid)
`4, 8, 12, 16, 20, 24, 32, 40, 56`. Screen side padding 16 (20 on big phones). Card padding 16.
Space between cards 12. Section gap 24 to 32. Related things close, unrelated things far (proximity = grouping).

## Shape and depth
Radius: `sm 8` (chips, inputs), `md 12` (cards, buttons), `lg 20` (bottom sheets, dialogs), `full` (FAB, avatars).
Elevation: prefer 1 px `line` borders; shadow only for floating things (FAB, bottom sheet):
`0 4 16 rgba(0,0,0,0.08)`.

## Sizes
Touch targets min 48 x 48 dp (56 for main buttons). Main button height 52 to 56, full width at bottom, label 18 px bold white on brand.
Input height 52. List row min 64 (72 with two lines). Icons 24 (20 inside chips). Bottom nav 64 to 72.

## Motion
150 to 250 ms, ease-out; only for feedback (press, sheet open, success tick). Respect "reduce motion".
No looping animations on data screens. Voice "listening" pulse is the one allowed loop.
