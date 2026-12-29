# Implementation status

Checked against the current local code on 2026-12-29. This describes implemented software behavior, not Iranian tax/legal compliance or a posted double-entry ledger.

## Implemented

- Persian RTL Next.js application, Better Auth owner setup/sign-in, company setup, customizable projects and expense/income categories.
- Local development and demo run with separate persistent PGlite and private document directories, separate env files, ports, Next build directories, and visible environment badges.
- Development startup refuses to initialize missing paths. The old corrupted PGlite files and recovery copies remain untouched. Migrations 0001–0007 are applied to the persistent development database; no development reset or seed was run for this milestone.
- Demo database can be rebuilt with `pnpm db:seed:demo`; the seed command explicitly rejects non-demo provider/environment/path configuration. Demo includes separate demo data and documents. Individual rows are not repeated with a demo label; the environment badge identifies the whole workspace.
- Structured transaction draft create/edit, amount entry in Rial/Toman with integer Rial storage, Jalali recognition date, categories, project allocations, contact selection for create/edit, payment status, approval/review state, and audit events.
- Contacts can be added and deactivated from settings. Deactivation preserves historical references. A selected active contact is validated against the current company and its name is saved as the transaction counterparty label.
- Transaction search and filters, private local document uploads/download authorization, duplicate document hash detection, dashboard/report views, and existing settlement/link flows.
- Unit/integration tests cover money conversion/validation, approval rules, settlement status/direction, PGlite database constraints, and competing settlement/payment-link requests.
- Database-level checks now reject non-positive settlement amounts, unsupported settlement directions, and allocation weights outside 1–10,000 basis points. Migration `0005` is applied to local development and demo databases; the suite exercises these checks on a fresh PGlite database.
- Operational cash/bank account register: owner can add, rename, and deactivate company accounts; it stores only labels, bank name, optional last four digits, and active state. No balance or ledger mapping is assumed. Migrations `0006`–`0007` add the register and transfer account links; identical source/destination IDs are rejected. Transfer approval requires two distinct active accounts belonging to the company. Approval remains operational and does not create a journal entry or cash balance. These additive migrations were applied to existing development and demo databases without reset or seeding.

## Partially implemented

1. **Contacts:** add/list/deactivate and transaction linking exist. Editing contact details, richer contact history, contact-backed settlement attribution, and reimbursement tracking remain.
2. **Transactions and settlements:** draft, review/approval, settlement capture and payment/receipt linking exist. Settlement writes lock the target transaction and check its remaining balance; payment/receipt links lock source and target and have a unique source-link index. PGlite integration tests now run competing calls and verify one settlement/link commits, losing calls return errors, and no extra settlement/audit rows persist. Transfer account selection is implemented against the operational cash/bank register, with company ownership/active checks and a database distinct-account constraint. Transfers do not yet update balances or post accounting entries. Refund linking and partial refunds, payable/receivable aging and browser-level workflow coverage remain. Independent-connection PostgreSQL concurrency is unverified.
3. **Demo coverage:** isolated dataset is functional and can be regenerated. Dedicated workflows for all demo transaction types and authenticated document transfer need broader E2E assertions.
4. **Financial views:** current reports/dashboard are operational views and may summarize demo records. Journal-based reports are not available because journal posting is not implemented. Recognition and settlement date ranges and clearer unassigned/company-wide project filters remain.
5. **Security/operations:** Better Auth and private local documents work locally. Password recovery/MFA, production authorization review, R2 integration verification, independent backup/restore automation, and migration rehearsal remain.
6. **Portability:** documented environment paths exist. Validated CSV import/export with preview, duplicate handling, and explicit commit remains.
7. **Testing:** `test:e2e` is an HTTP smoke suite for environment isolation, setup/sign-in rendering, anonymous route protection, and invalid bootstrap token rejection; it is not a browser-level end-to-end suite.

## Missing

- Full transfer, refund and partial refund workflows with explicit accounts and original transaction links.
- Founder reimbursement tracking that distinguishes an explicitly repayable personal payment from a capital contribution.
- Complete financial contact workflows and settlement contact attribution.
- General ledger, balanced double-entry posting, immutable posted journals, reversal/replacement, account balances, and journal-based financial reporting.
- CSV import/export, independent verified backup/restore tooling, and complete browser E2E coverage.
- Optional deterministic Persian quick entry; it remains outside the current milestone and must never post automatically.

## Blocked by explicit accounting approval

- Chart of accounts and category/type mappings.
- Journal posting rules for expenses, income, settlements, transfers, refunds and fees.
- How opening balances are entered and the offset account used; until verified balances and dates exist, the dashboard must show “Not configured.”
- Fiscal-period closing/locking, tax/VAT treatment, and Iranian statutory reporting assumptions.

## Current environment milestone

- New persistent development and isolated demo environments are initialized and running on ports 3000 and 3001. All old database/recovery paths were preserved. No production service or data was touched.
- Demo reset is explicit and limited to `.local-data/demo`; ordinary build/start commands do not seed or migrate either local database.
- Bootstrap tokens are kept in `.env.development.local` and `.env.demo.local`; users choose their own password in the owner setup screen.
- Next milestone: complete original-linked full/partial refunds, then add due dates and outstanding payable/receivable views. Accounting posting remains gated by policy approval.
