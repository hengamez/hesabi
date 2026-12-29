# Accounting domain model

## Bounded contexts

1. **Operational capture:** simple transaction drafts, invoice facts, settlements, projects and contacts.
2. **Ledger:** chart, period, journals, opening/closing and immutable posted lines.
3. **Tax/compliance:** effective tax rules, classifications, official mappings, document evidence and export/submission history.
4. **Identity/audit/storage:** owner and future roles, audit events, private documents and backup manifests.

Keep these as modules in the existing Next.js/Drizzle application. No microservices are needed.

## Entity decision matrix

| Requested concept | Decision | Suggested relationship / reason |
|---|---|---|
| Company | Existing `companies`; extend with legal identity, base currency and policy versions only after confirming needs | Tenant root |
| FinancialYear | Add before ledger posting | Company, Jalali label, Gregorian start/end, tax year reference, status, opened/closed by/date, close journal; separate internal year from tax period |
| Account / AccountGroup | Existing `accounts` can evolve; add group/postable/normal balance/valid dates and explicit parent constraints. Separate `account_groups` only if group metadata/official mappings require it | Recursive chart plus versioned group taxonomy |
| Contact / Party | Existing generic `contacts` is an appropriate party directory initially | Add legal/tax identifiers and typed role links only as verified; subledger dimension uses contact ID |
| Customer / Supplier / Employee | Do not duplicate `contacts` now | Role/type association; employee-specific HR/payroll data belongs to a later bounded module |
| Project / CostCenter | Existing `projects` is sufficient for current three cost centers | Rename/add separate `cost_centers` only if structure differs materially |
| Invoice / InvoiceLine | Add only for invoicing/structured tax line evidence or customer billing; don't treat every current transaction as an invoice | Invoice is commercial evidence/obligation, not a payment; line stores quantity/unit/price/discount/tax category and immutable totals snapshot |
| Expense / Revenue | Do not duplicate `transactions` for these concepts initially | Transaction kind/subtype and recognition metadata; separate settlement stays separate |
| Receipt / Payment | Existing transaction and settlement relation can represent operational events; decide if receipts/payments are document types or settlements after workflow audit | Payment/receipt never doubles as expense/revenue |
| BankAccount / CashAccount | Existing `accounts` with cash flag is not yet enough for bank reconciliation | Use GL cash account + bank/cash subledger metadata; avoid parallel competing balances |
| JournalEntry / JournalEntryLine | Missing; must be added before any posted accounting claim | Entry header + immutable lines with company/year/account/date/amount/currency/source/mapping snapshots/dimensions |
| TaxRule / TaxMapping | Missing; add to tax bounded context before calculation/export | Effective-dated rule plus line-level tax evidence and mapping snapshots |
| Attachment | Existing `documents` | Add evidence class, legal retention/hold fields and invoice link when useful; keep original object immutable |
| AuditLog | Existing `audit_events` | Strengthen with DB append-only enforcement, correlation IDs, event schema version, request actor and before/after redaction policy |

## Core relationships

`Company 1—N Project, Contact, Account, FinancialYear, Transaction, Document, TaxRule`
`Transaction 1—N TransactionAllocation, Settlement, Document, optional Invoice`
`JournalEntry 1—N JournalEntryLine; JournalEntryLine N—1 Account; line optionally references Transaction, InvoiceLine, Settlement, Contact and Project`
`TaxRule 1—N TaxMapping; invoice/tax line snapshots rule version and calculated amounts`
`FinancialYear 1—N JournalEntry; open/close records are entries with explicit type and immutable status`

## Lifecycle and authorization

Operational flow: `Draft → Review → Approved → Posted`. `Rejected` returns with reason; `Cancelled` is allowed before posting with actor/reason and audit. After posting, prohibit edit/delete: correction is a linked reversal and replacement. Posted state is assigned only by a server-side posting service after policy, period, scope and balance validation. Owner/reviewer/poster roles should be explicit; for a single-owner MVP, record the actor even if roles are not split yet.

Keep review approval distinct from journal posting. Approval means the owner accepts business facts; posting means the approved, fully classified event has balanced ledger effects. A pending or unknown classification remains draft/review, never guessed.

## Invariants

- Amounts have explicit currency/unit at input and integer Rial canonical ledger amount. Reject zero/negative where the domain requires positive magnitude; represent debit/credit as separate non-negative line sides or a rigorously typed signed model.
- Every posted entry belongs to one company and one open financial period, has a unique posting sequence and source/audit linkage.
- Journal debits equal credits in integer Rials in a database-enforced atomic posting boundary.
- A posted source transaction cannot be posted a second time; reversals/replacements point to originals and are themselves balanced entries.
- Settlement sum cannot exceed recognized outstanding amount without an explicit excess/refund workflow. A source payment/receipt can be applied only once unless allocation across multiple obligations is modeled explicitly.
- Invoice, expense/revenue recognition and cash settlement are distinct linked records. Cash flow and profit are not interchangeable.
- Allocation percentages are integer basis points, valid, non-duplicated per project and total 10,000 when the selected mode is shared. Company-wide and unallocated are separate states.
- Do not cascade-delete posted business/evidence history. Use soft archive, reversal, retention hold and verified backup.
- Effective-dated accounting/tax mappings are snapshotted per posted line; never rewrite history by changing a current mapping.

## Data precision and calendars

Continue integer Rial amounts for currency minor-unit precision. If non-IRR currencies are later accepted, store currency code, minor-unit exponent, exact integer minor units and dated FX source/rate separately. Use rational/integer arithmetic for tax percentages and define round-half policy explicitly per rule. Store Gregorian dates in PostgreSQL `date`/UTC timestamps and render Jalali; preserve input calendar only as UI metadata if needed. Model company financial year and tax reporting period separately.
