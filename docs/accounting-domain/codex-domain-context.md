# Codex domain context — YouX Finance

Use this file at the start of future accounting-domain work.

## Product and architecture

- Persian-first RTL YouX Studio finance tool; owner should not need accounting terminology.
- Existing Next.js/TypeScript + Drizzle architecture. Local persistent PGlite dev and isolated PGlite demo; production is future Neon/Vercel/private R2. Never mix development/demo/production paths or seed dev with financial sample records.
- Read `current-state.md`, `iranian-tax-requirements.md`, `journal-and-posting-rules.md` and `IMPLEMENTATION_GAPS.md` before touching accounting code.

## Rules that must not be broken

- Amount input labels unit explicitly (Rial/Toman); store canonical integer Rial. Avoid floating point. Use explicit rational/rounding policy for percentage calculations.
- Recognition date and settlement date are distinct. Expense is not payment; revenue is not receipt; invoice/obligation is not settlement; cash flow is not accounting profit.
- Never invent amount/date/vendor/payment method/tax/classification/account/project allocation/opening balance. Unknown remains visible and blocks the dependent action.
- Founder personal payment is not automatically a founder loan or capital contribution. Require explicit classification.
- Approved business facts are not posted accounting. Posting is a separate server-authorized atomic action.
- Every posted entry must balance and belong to an open financial period. Posted records are immutable; correct through linked reversal and replacement with append-only audit.
- Opening balances remain “Not configured” until verified amounts and effective dates are entered. Do not convert unknown into zero.
- Keep legal tax/account mappings effective-dated, source-cited, reviewed and snapshotted. Never hardcode current annual rates/thresholds/deadlines without authoritative version and date.
- Keep official tax and commercial-books exports in decoupled adapters. Preview/validate; never submit to government systems automatically.
- Do not claim Iranian tax/legal compliance without professional validation.
- Do not infer any Liyam feature from navigation labels or marketing. The actual logged-in demo has not been inspected; connected browser was unavailable on 2026-12-29.

## Technical integrity checks

- Enforce company ownership on every query/write and attachment route.
- Use DB constraints/transactions/locks for positive monetary magnitude, valid statuses, allocations, settlement association, idempotency and journal balance; UI-only guards are insufficient.
- Preserve original uploaded document bytes, private storage, hash, metadata and access audit. No cascade deletion of posted/evidence history.
- Store Gregorian database dates consistently; render Jalali. YouX internal fiscal year is approved as 1 Mehr through 31 Shahrivar; do not assume this is the tax year.
- Migrations are ordered and additive; build must not mutate DB; no production changes without explicit approval.

## Open gating questions

Current effective Iranian accounting framework and statutory financial-year duties; approved chart and account mappings; recognition/prepayment/lease policies; founder loan/capital; opening balances/offset; fiscal close/reopen; VAT registration and service classifications; invoice types/effective dates; tax deduction/credit evidence; payroll/insurance scope; official commercial-books schema/deadline/account catalogue. Resolve with a licensed Iranian accountant/legal adviser and current primary sources before implementing the associated rule.
