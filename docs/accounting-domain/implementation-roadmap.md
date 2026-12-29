# Implementation roadmap

Prioritized from the current source audit. Research/documentation is not permission to post accounting or to claim tax compliance.

## P0 — Protect and complete operational records

1. **Partial:** database checks now enforce settlement amount > 0, direction ∈ {inflow, outflow}, and allocation basis points 1–10,000; settlement actions lock obligation rows before checking remaining balance. Still needed: transaction kind/status and positive-magnitude checks, allocation uniqueness/total, company-scoped category/account relationships, and concurrency E2E.
2. Complete contacts: edit details, role validation, stable historical references, typed contact selection for settlement. Distinguish founder reimbursement from capital funding only on explicit user choice.
3. Finish payment/receipt application, transfer (explicit source/destination cash accounts), refund and partial refund flows; every link has original source, amount, settlement date, audit reason, duplicate and remaining-balance rules.
4. Add due date and obligation outstanding views; recognition date and settlement-date range filters; project states for company-wide/shared/unassigned.
5. Add browser E2E for owner bootstrap, create/edit/review, settlement races/linking, document auth/hash, transfer/refund validation, environment isolation and invalid state.

## P1 — Resolve policy before ledger

6. Accountant review and approval of chart, account types/normal balances, category mappings, leases/prepayments, founder loan/capital, expense recognition, taxes, corrections and fiscal close.
7. Determine financial-year metadata (internal 1 Mehr–31 Shahrivar vs tax-year), period open/close/reopen authorization, opening balance proof/offset and migration/backfill policy.
8. Capture decisions, effective date, authoritative reference, approver and policy version in an ADR before migration.

## P2 — Ledger core

9. Add FinancialYear, JournalEntry, JournalEntryLine and effective-dated account mappings; convert varchar state to checked enum/domain constraints without breaking existing draft records.
10. Implement atomic, idempotent posting from approved fully classified transactions; balanced debit/credit DB enforcement; immutable posted entries; reversal and replacement; period lock.
11. Add verified opening balances through balanced opening journal with no unknown-as-zero defaults.
12. Add trial balance, journal book, general ledger and account statements with reconciliation tests.

## P3 — Evidence and tax readiness

13. Create tax facts/rules/mappings with effective dates and rule snapshots. First scope only confirmed YouX transaction types; don't add rates before source and review.
14. Obtain current official e-invoice/commercial-book schemas; build separate adapters with preview, validation, unmapped warnings, exact Persian encoding, version/hash and manual submission history.
15. Add deductible/non-deductible and input VAT evidence workflow only after legal/tax review; book-to-tax bridge remains separate from book P&L.

## P4 — Portability, resilience, release

16. Validated CSV export/import preview and duplicate/commit controls; full export of DB rows + private documents + hashes.
17. Independent encrypted backup/restore rehearsal; environment separation and production secret/authorization tests.
18. Optional deterministic Persian quick entry. Suggestions never approve or post. AI is excluded unless specifically designed as offline/local and separately approved.
19. Production checklist and deployment review; do not deploy or apply production migrations without explicit approval.

## Completed operational foundation milestone — cash/bank register and transfer

- Added a company-scoped operational cash/bank register that can be created, renamed, and deactivated without creating a balance or chart-of-accounts mapping.
- Transfer drafts accept explicit source and destination accounts; approval requires distinct, active accounts belonging to the company. The detail screen shows both endpoints and clarifies that approval is not ledger posting.
- Migrations 0006–0007 are additive; no balances or sample financial activity were seeded.
- Tests cover transfer validation and database constraints. PGlite still does not verify independent-connection PostgreSQL behavior.

## Next smallest valuable milestone

Implement original-linked full/partial refund handling with separate refund direction and amount, preserving the original transaction and settlement history; add concurrency/duplicate-link tests. Then add due dates and outstanding payable/receivable views. Do not begin journal mapping/posting until accounting policies are approved.
