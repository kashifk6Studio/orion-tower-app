---
name: k6-apps-money-safety
description: Payments and accounting safety for K6 apps. Use for any feature that records, takes, splits, discounts, taxes or refunds money (rent, service charge, fuel sales, salon bookings, fees, salaries), to stop double payments, wrong-account refunds, rounding errors and missing money, with tests and a daily match.
---
# K6 Apps money safety (payments and accounting)

Risk level: always HIGH (see `k6-apps-risk-audit`). Use with the business rules from
`k6-apps-business-analyst`. Every rule below needs a unit test before the feature ships.
K6 apps mostly RECORD money; if an app ever MOVES money (payment gateway, payouts), stop and tell Kashif first:
that needs a licensed payment provider, its test mode, and a separate review.

## 1. How money is stored
- Whole numbers only: rupees (or paisa if the business uses paisa). Never floats for money.
  Litres or quantities: fixed decimals (e.g. 2), compare with a tolerance, never exact float equality.
- One calc module per app (e.g. `calc.js` / `calc.gs` / `money.dart`) with unit tests; screens never do maths.
- Rounding: one written rule (e.g. round half up to whole rupee at the END, per line or per total, as the
  business does it). Test: totals on screen = PDF = Excel = the paper report.
- Every amount saved WITH its context: date (Pakistan time), who, method (cash / bank name / JazzCash /
  Easypaisa / Raast / cheque), account it landed in, reference number, and the rate used at the time.
  Old records never change when rates or prices change later.

## 2. Ledger rules (no silent changes)
- Append-only: entries are never edited or deleted. A mistake = a reversal entry + a new correct entry,
  both linked, both with a reason. The screen may show "corrected", the record keeps both.
- Every change writes a change-log row: old, new, who, when, why, source (touch / voice / AI / admin).
- Balance = sum of entries (computed), never a typed number. Opening balances are their own entry type.
- Discounts and waivers: own entry type, reason required, who approved; owner can see a monthly list.

## 3. Payments in
- **No double payments**: each payment gets an id made ONCE on the device when the form opens
  (idempotency key). Retries, offline sync and double taps send the same id; the server saves it once.
  Test: tap Save twice, kill the app mid-save, sync twice -> one payment.
- Same reference number (bank / JazzCash transaction id) twice -> warn before saving.
- **Partial payments**: allowed only where the rules say; remaining due is computed and shown; the due
  "red dot" stays until the full amount (minus approved discounts) is paid.
- **Advances**: recorded as advance, applied to a specific month or bill by a clear action, never silently.
- **Split payments** (one bill, two accounts): each part its own entry with its own account; parts add up
  to the total, test it.
- "Paid" means the money was received. If the app marks paid from a screenshot or promise, show
  "awaiting confirmation" until someone confirms it reached the account (daily match, section 5).

## 4. Refunds and money out
- A refund links to the original payment and goes back ONLY to the same method and account,
  unless the owner approves a change with a written reason (logged).
- Refund total can never be more than what was paid (minus earlier refunds). Test it.
- Refunds, salary and large payouts above a limit Kashif sets: second person (or owner PIN) approves.
- Show the receiving name / account (last 4 digits) on the confirm card before saving.

## 5. Daily match (reconciliation)
- Each day (or at closing): app totals per method vs cash in hand, bank statement, JazzCash/Easypaisa history.
- Differences go on a "not matched" list with amount, date and who must check; never auto-"fixed".
- Month-end: list of open dues, advances, refunds pending, discounts given, tax deducted.

## 6. Tax
- Tax % comes only from Kashif / the client's accountant, stored with a start date; old records keep their rate.
- Record tax deducted as its own line (amount, by whom, certificate number if any). Never give tax advice.

## 7. Tests every money feature must have
Double tap / retry / offline sync = one entry; partial + full payment; split across 2 accounts; refund to the
same account only; refund more than paid = blocked; discount needs a reason; reversal keeps history;
rate change does not change old records; totals match PDF/Excel/paper; a sample day from
`docs/BUSINESS_RULES.md` gives the expected closing balance.

## Report line (goes into the audit report)
`Money safety: x/y rules tested PASS, not tested: ... (why)`. Never say "no money bugs possible".
