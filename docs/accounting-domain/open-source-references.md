# Open-source accounting references for YouX Finance

Reviewed 2026-12-29. This is a pattern study, not a legal/accounting policy approval. No source code or assets were copied.

## Comparison

| Project | Useful implementation patterns | Fit for YouX | Do not copy directly |
|---|---|---|---|
| [ERPNext](https://github.com/frappe/erpnext) | Sales and purchase invoices are operational documents that create ledger effects only on submit. Payment Entry is a separate cash event that allocates against invoices and handles partial/outstanding amounts. Internal transfer has explicit source and destination cash/bank accounts. Deferred revenue is driven by invoice-line service dates and a schedule, separate from payment. Projects/cost centers are dimensions on accounting rows. | Strong reference for service/software invoices, settlement allocation, deferred SaaS revenue, and keeping invoice, cash, and ledger dates distinct. | Frappe DocType/event architecture, broad ERP features, stock assumptions, and its regional tax templates. Its account defaults and tax behavior are not Iranian policy. ERPNext is GPL-3.0; review license obligations before any code reuse. |
| [Frappe Books](https://github.com/frappe/books) | Small-business scope; invoice, purchase, payment, return, chart, journal, and reports are recognizable workflows. Its model/report organization can inform a compact application. | Useful UX and domain-size reference for an owner-managed company; mobile navigation is also relevant. | Inventory/POS breadth and India GST rules are outside YouX's initial scope. The specified repository is archived/read-only and AGPL-3.0; use as a reference only unless license obligations are reviewed. The newer [frappe/frappe-books](https://github.com/frappe/frappe-books) repository describes a Frappe-hosted version but uses the Frappe framework. |
| [Dolibarr](https://github.com/Dolibarr/dolibarr) | Separate invoice card with lines, status, payments, bank account, documents, and linked objects; partial payments feed invoice remaining amount. Credit notes/returns are explicit documents. Modules can be enabled independently. | Good reference for practical invoice detail screens, payment history, and module navigation that grows incrementally. | Its PHP/module architecture, broad ERP surface, default localization, and tax/accounting mappings. Do not infer Iranian requirements from its French/European workflows. GPL-3.0-or-later; no code/assets reused. |
| [LedgerSMB](https://github.com/ledgersmb/LedgerSMB) | Strict separation of AR/AP documents, payments, chart accounts, journal/GL, projects, and reports. Its database-centric business logic and permission model emphasize financial invariants and auditability. | Useful as an accounting-model reference for subledgers, account hierarchy, project dimensions, and reports derived from ledger records. | Database-role-centric deployment and older UI patterns do not fit the current Next.js modular monolith. Its sample chart, currency handling, tax rules, and statutory reports are jurisdiction-specific. Project documentation identifies GPLv2; no code reused. |

## Most useful patterns

1. **Keep four records conceptually distinct:** commercial invoice/obligation, recognition event, cash settlement, and posted journal. An invoice can be unpaid or partly paid; payment allocation reduces the receivable/payable, not revenue/expense a second time.
2. **Store allocations, not only a computed status.** A payment has its own date, account, amount, and one or more invoice allocations. Outstanding is derived from invoice total less valid allocations, protected in the write transaction.
3. **Make a transfer a cash movement.** It names two distinct company cash/bank accounts and one settlement date. It does not create income, expense, customer, or supplier balances.
4. **Keep returns linked.** A refund/credit note references the original invoice or transaction and amount; do not represent it as an unlinked negative expense or income.
5. **Model recurring service periods separately from billing and receipts.** Annual invoicing/collection does not establish that the full amount is earned immediately. A future schedule needs contract period, line-level policy, and approved ledger mappings.
6. **Report from the right source.** Operational outstanding reports come from invoices/allocations; cash movement comes from dated settlements/transfers; formal P&L, balance sheet, trial balance, and GL must come from posted journal lines.
7. **Put project and party references on the underlying line/settlement.** This supports project revenue/cost and party history without inventing totals from category labels.

## Adaptation for Iran and YouX

- Use the existing generic `contacts` and `projects` roots; add customer/supplier/contractor roles and Iranian identity fields only when their purpose and validation are established. Keep contractors outside payroll.
- Keep Gregorian database dates and Jalali entry/display. Keep integer Rials canonical; Toman is an explicit UI conversion.
- Store per-line tax classification, evidence, effective rule version, and calculation snapshot. Do not copy Indian GST, EU VAT, Canadian GIFI, or any sample rate/account map. Leave classification pending when there is no reviewed Iranian source.
- Keep the internal 1 Mehr–31 Shahrivar financial year distinct from statutory tax periods.
- Do not add physical item stock, manufacturing, or inventory valuation for digital software/services.
- Do not import a reference chart of accounts. YouX's chart and category-to-account mappings remain gated on explicit accounting review.

## Recommendations for the existing codebase

- Stay in the current Next.js/TypeScript + Drizzle + PGlite/PostgreSQL modular monolith. Add operational invoice and account subledger models without making them pretend to be journal rows.
- Reuse `transactions`, `contacts`, `projects`, `settlements`, `transaction_allocations`, `documents`, and `audit_events` where semantics match. Add an invoice/line aggregate only when it can retain immutable commercial totals and link to one receivable transaction; avoid a parallel second balance source.
- Reuse settlement row locks and duplicate-link constraints. Extend a payment allocation as a transactionally validated relation and derive the remaining amount from stored Rial integers.
- For internal transfers, require active source and destination cash/bank accounts, distinct IDs, positive integer Rial amount, date, and audit event. Do not show balances until verified opening amounts and account movements can be reconciled.
- Keep approval separate from posting. Report copy must state whether a view is operational or ledger-derived.
- Add unit/integration tests against fresh PGlite migrations; document that PGlite single-engine tests do not prove independent PostgreSQL connection behavior.

## Source locations for future inspection

- ERPNext: [`erpnext/accounts/doctype/sales_invoice/`](https://github.com/frappe/erpnext/tree/develop/erpnext/accounts/doctype/sales_invoice), [`payment_entry/`](https://github.com/frappe/erpnext/tree/develop/erpnext/accounts/doctype/payment_entry), [`general_ledger.py`](https://github.com/frappe/erpnext/blob/develop/erpnext/accounts/general_ledger.py), [`deferred_revenue.py`](https://github.com/frappe/erpnext/blob/develop/erpnext/accounts/deferred_revenue.py), and [Accounts Receivable report](https://github.com/frappe/erpnext/tree/develop/erpnext/accounts/report/accounts_receivable).
- Frappe Books: [`models/`](https://github.com/frappe/books/tree/master/models), [`backend/`](https://github.com/frappe/books/tree/master/backend), [`reports/`](https://github.com/frappe/books/tree/master/reports), and [`regional/`](https://github.com/frappe/books/tree/master/regional).
- Dolibarr: [`htdocs/compta/facture/`](https://github.com/Dolibarr/dolibarr/tree/develop/htdocs/compta/facture), [`htdocs/compta/paiement/`](https://github.com/Dolibarr/dolibarr/tree/develop/htdocs/compta/paiement), [`htdocs/compta/bank/`](https://github.com/Dolibarr/dolibarr/tree/develop/htdocs/compta/bank), and project code under [`htdocs/projet/`](https://github.com/Dolibarr/dolibarr/tree/develop/htdocs/projet).
- LedgerSMB: [`sql/Pg-database.sql`](https://github.com/ledgersmb/LedgerSMB/blob/master/sql/Pg-database.sql), [`doc/manual/`](https://github.com/ledgersmb/LedgerSMB/tree/master/doc/manual), [`UI/`](https://github.com/ledgersmb/LedgerSMB/tree/master/UI), and [`lib/`](https://github.com/ledgersmb/LedgerSMB/tree/master/lib).

## Sources

- [ERPNext Payment Entry](https://docs.frappe.io/erpnext/payment-entry), [Sales Invoice](https://docs.frappe.io/erpnext/sales-invoice), and [Deferred Revenue](https://docs.frappe.io/erpnext/deferred-revenue) documentation.
- [ERPNext repository and GPL-3.0 license](https://github.com/frappe/erpnext).
- [Frappe Books repository, archive notice, feature summary, and AGPL-3.0 license](https://github.com/frappe/books).
- [Dolibarr repository](https://github.com/Dolibarr/dolibarr) and [project copyright/license statement](https://github.com/Dolibarr/dolibarr/blob/develop/COPYRIGHT).
- [LedgerSMB repository](https://github.com/ledgersmb/LedgerSMB), [database schema](https://github.com/ledgersmb/LedgerSMB/blob/master/sql/Pg-database.sql), and [manual/license](https://book.ledgersmb.org/1.12/split-book/sec-ledgersmb-license.html).
