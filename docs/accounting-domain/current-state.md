# Current state of YouX Finance

Reviewed 2026-12-29. This document describes source code and migrations visible in the workspace, not production behavior. No production database was changed.

## Runtime and data isolation

- Next.js 15 + TypeScript, Persian-first RTL, Tailwind and shadcn-style components.
- Local development: PGlite/PostgreSQL at `.local-data/development/postgres`, local private files under `.local-data/development/documents`, port 3000.
- Demo: independent PGlite and document paths under `.local-data/demo/`, port 3001. `pnpm db:seed:demo` is guarded to demo only. Development has no seeded finance activity.
- Older corrupt PGlite data and recovery copies are retained outside the new dev data path. Runtime markers and exact path checks fail closed.
- Future production design is Neon PostgreSQL + Vercel + private R2. No production service is provisioned. Better Auth is used locally; no government/tax integration exists.
- Migrations 0001–0007 are checked in. Drizzle schema/migrations define company, project, category, ledger account, operational financial account (cash/bank register), contact, transaction, allocation, settlement, audit event, opening balance, document, bootstrap claim and Better Auth entities.

## Existing domain records

| Concept | Current implementation | Important gap |
|---|---|---|
| Company | `companies` with legal/display name, currency, timezone | Legal/tax identifiers, entity classification, official fiscal calendar and policy version absent |
| Project/cost center | `projects`, allocation rows in basis points | Allocation DB constraints, archival policy and audit coverage need review |
| Category | Company scoped, expense/income kind, optional default account | Account mappings exist as a nullable pointer but are not approved or posted |
| Account | Account code/name/type/parent/active/cash flag | No journal lines, hierarchy constraints, normal balance, currency or tax mappings |
| Contact/party | Generic contact type, display name, email/phone/notes/active | No separate customer/supplier/employee entity or typed legal identity; no contact ledger |
| Transaction | kind/status/recognition date/amount Rials/entered unit/category/contact/settlement status/funding type/related transaction | Free varchar values, no invoice model, lifecycle mixes operational review with `approved`; no posted state/ledger |
| Settlement | transaction link/date/amount/direction/source transaction/contact/account/notes | Account and contact are optional, controls partly in server action, not a journal |
| Document | private storage key, original name, MIME, bytes, SHA-256, status, uploader | Tax evidence classification/retention/legal hold metadata absent |
| Opening balance | account, signed Rial amount, effective date, verifier/time/source note | No workflow/UI, no balanced opening journal, no current fiscal period relationship |
| Operational financial account | Company-scoped cash/bank label, optional bank name and last four digits, active state; used as transfer endpoints | No balance or ledger mapping; no verified opening balance, movement ledger, or reconciliation yet |
| Audit event | actor, entity, action, JSON before/after | Append-only not yet enforced by DB permissions/triggers; some draft fields can be updated |

There are no `financial_years`, `journal_entries`, `journal_entry_lines`, `invoice`, `invoice_line`, `tax_rule`, `tax_mapping`, account-group, close/lock, payroll, bank-reconciliation, or commercial-book submission tables in the current schema. Do not add all of these automatically: see the domain model and roadmap.

## Implemented user behavior

- Owner setup/authentication, company settings, project/category customization, transaction create/edit, search/filter, recognition date, rial/toman input, allocation, review/approval, attachments and document hash warnings.
- Settlement capture and basic payment/receipt association flows are present. Settlement insertion locks the target transaction and checks remaining balance. Payment/receipt association locks source and target, and the source transaction has a unique settlement-link index. Competing calls are covered in PGlite integration tests. Migration 0005 adds database checks for positive settlement amounts, supported settlement directions and allocation basis points in the 1–10,000 range. Migrations 0006–0007 add the operational cash/bank register and distinct source/destination transfer fields. Transfers require two active company accounts at approval but do not update balances or post accounting entries.
- Reports/dashboard are operational views; they are not a complete trial balance or official statement package. Unknown opening balances must not be displayed as zero.
- Current tests: 32 tests including fresh-PGlite migration/invariant, transfer account scope and competing-settlement checks, plus an HTTP smoke E2E script for environment/auth boundary checks. It does not cover all financial workflows in a real browser.

## Integrity review

The app uses integer Rial storage (`bigint`) for primary transaction and settlement amounts, which avoids binary floating point. Keep conversion and percentage calculations as integer/rational arithmetic; define explicit rounding only in effective-dated tax rules. UI formatting must not change persisted value.

Current schema has material gaps before posting: no database CHECK for transaction magnitude, accepted kind/status values, allocation total, or journal balance; no immutable posted journal table; and business actions need consistent tenant/company scoping. PostgreSQL supports cross-row journal balance through a deferred constraint trigger or atomic posting function, not a simple row CHECK. PGlite uses one local database engine for this integration test, so it does not prove behavior under independent PostgreSQL connections or Neon load. Authentication and object storage authorization require separate production review.

## Verified environment commands

`pnpm typecheck`, `pnpm lint`, `pnpm test` (32 tests), `pnpm test:e2e` (HTTP smoke), and `pnpm build:isolated` passed during the latest local milestone. Migrations 0005–0007 were applied to local development and demo only. The demo application remains separate from development. This is not a tax-compliance or production-readiness verification.
