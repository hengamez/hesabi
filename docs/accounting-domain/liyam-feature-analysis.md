# Liyam application feature analysis

Research date: 2026-12-29. The logged-in demo was inspected in Chrome at [demo.liyam.cloud](https://demo.liyam.cloud/). This is a UI-level review of the visible demo. No records were created, edited, deleted, exported, or submitted. Values and organization names shown belong to demo data and are not YouX data.

## Evidence limits

Pages were opened and reviewed where listed below. A visible navigation item is not evidence that its underlying workflow was verified. In particular, journal posting effects, permission enforcement, audit behavior, tax calculations, and the meaning of sample balances were not tested by changing records. Where a page exposed a search/filter dialog, its fields were observed but no report was generated from altered parameters. “Not inspected” means the route or workflow was not opened in this pass; it does not mean that the feature is absent.

## Inspected modules

### Accounting workspace — `/accounting/home`

- **Purpose/business concept:** landing dashboard for the accounting area, scoped to a selected company and financial year. The demo header showed a company selector/context and financial year `1405 (ادواری)`.
- **Visible content:** two dashboard panels, “مانده حسابها به تفکیک گروه حساب کل” with monthly/yearly controls and “دارایی - بدهی - سرمایه”. Each showed a “برای نمایش کلیک کنید” prompt rather than immediately visible chart values.
- **Workflow/validation:** dashboard drill-in was not followed; no validation behavior applies to the visible landing state.
- **Accounting effects/output:** no effect tested. The page suggests grouped account balances and an assets/liabilities/equity summary, but calculation basis was not verified.
- **YouX relevance:** useful pattern for a compact dashboard, but YouX should show “not configured” for unknown opening balances and must not turn absent values into zero.

### Accounting documents — `/accounting/document/1`

- **Purpose/business concept:** list of accounting documents/journal vouchers.
- **Visible fields:** document number, date, debit, credit, creator, status, reference, item count, and description. Pagination and a document filter/search are visible.
- **Actions/workflow:** toolbar exposed New, aggregate new documents, legal-books Excel output, status change, delete (disabled until selection), and search. Opening New displayed a blank “فرم افزودن سند” with date (pre-filled to the demo's current date), description, save and cancel. The form was cancelled without submission.
- **Validation/accounting effect:** not tested. The list had demo rows with statuses including “باز” and “ناقص”; their business meaning and whether they are postable were not verified. Do not treat sample debit/credit values as proof of balanced posted entries.
- **Output:** a legal-books Excel action is visibly offered; file format and output validation were not inspected.
- **YouX relevance:** clear source-document list and visible status are relevant; YouX should distinguish business transaction approval from journal posting and preserve immutable posted history.

### Chart of accounts and account groups — `/accounting/account/totalgroup`, `/accounting/account/totalgroupdetail/9;mode=view;view=null`, `/accounting/account/totaldetail/47;mode=view;view=null`

- **Purpose/business concept:** nested account setup: account groups → general accounts → subsidiary/detail accounts.
- **Visible fields/workflow:** group list included code, title, group kind, type, nature, and operations. A sample hierarchy included current assets, fixed assets, liabilities, equity, income, expenses, and other. Opening the current-assets group displayed general accounts such as cash, short-term investments, trade receivables, other receivables, inventory, and orders/prepayments. Opening cash showed detail accounts including cash boxes, named bank accounts, petty cash, and deposits.
- **Actions:** New and Excel controls appeared; delete/transfer controls appeared disabled in the inspected list state. No account was created, changed, imported, or deleted.
- **Validation/accounting effect:** not tested. Presence of a debit/credit nature or permanent/temporary type is observed UI data, not confirmation of posting rules or legal mapping.
- **Outputs:** lists and hierarchy views; no export was run.
- **YouX relevance:** hierarchy can inform the future internal chart model, but the Liyam demo’s codes and labels must not be copied as an approved YouX chart.

### Trial balance — `/accounting/report/balance`

- **Purpose/business concept:** balance summary at selectable account levels.
- **Visible fields:** code, title, opening debit/credit balances, debit/credit movement, and ending debit/credit balances. Tabs allow کل, معین, تفصیلی 1, تفصیلی 2. Print controls offered two-, four-, and six-column layouts.
- **Parameters:** a dialog titled “جستجوی اسناد” exposed report basis by date or document number, an option labelled “مانده صفر”, and a checkbox for showing detail 1 with general and subsidiary accounts. Generate was disabled in the inspected initial dialog state; no parameterized report was generated.
- **Validation/accounting effect:** not tested. Visible sample values were not independently reconciled.
- **Output:** print layouts; no print/export performed.
- **YouX relevance:** account-level views and explicit opening/movement/ending columns are useful concepts. YouX must retain unknown opening balances as unknown.

### Income statement — `/accounting/report/costbenefit`

- **Purpose/business concept:** report titled “گزارش سود و زیان”.
- **Visible controls:** parameters and print at detailed level 2, detailed level 1, subsidiary, and general-account levels; a tabular result area was present.
- **Fields, filters, calculations, validation and accounting effects:** not fully verified. No report parameters were changed and no calculation was reconciled.
- **YouX relevance:** supports offering management reporting by account hierarchy, but YouX must derive financial reports from posted entries only once accounting policy and posting are approved.

### Journal book — `/accounting/report/documenttotal`

- **Purpose/business concept:** report titled “گزارش دفتر روزنامه”.
- **Visible columns:** date, document number, general-account code/title, debit, credit, and running debit/credit totals. Pagination showed 50 demo rows across two pages. The toolbar exposed parameters, print and Excel output.
- **Parameters and validation:** a parameter/search dialog was seen; report-specific filtering and correctness were not verified. No export or print was executed.
- **Accounting effect:** read-only report surface; underlying journal creation/posting rules remain unverified.
- **YouX relevance:** useful audit/report shape; source transaction and settlement references should also be traceable in YouX.

### Account movement — `/accounting/report/detailflow`

- **Visible filter fields:** detail account 1, detail account 2, subsidiary account, from/to date, display currency, and show previous balance. The report-generation button was disabled in the initial state.
- **Purpose/business concept:** account movement/statement query. Result columns, date validation, balance calculation, and export were not inspected because no filter was supplied or submitted.
- **YouX relevance:** supports date-filtered account statements, while YouX should label recognition and settlement dates separately.

### Detailed account report — `/accounting/report/detailedcustomeraccount`

- **Visible state:** search dialog offered detail account 1, subsidiary account, detail account 2, and from/to date controls. No parameters were entered or report generated.
- **Purpose, outputs, calculations, validation, and accounting effects:** not verified beyond the page title and filter fields.
- **YouX relevance:** potentially useful for contact/account statements; exact behavior remains unverified.

## Accessible navigation observed, pages not inspected

The accounting navigation visibly exposed these routes, but their pages/workflows were not opened in this pass:

| Page/module | Visible route or status | What remains unverified |
|---|---|---|
| Account controls | `/accounting/account/accountwarning` | Meaning of warnings, correction workflow, validation and ledger impact |
| Undocumented entries | `/accounting/account/undocumented` | Queue contents, definition, workflow, and resolution effect |
| Working capital | `/accounting/report/workingcapital` | Formula, inputs, periods, output and reconciliation |
| Balance sheet | `/accounting/report/finalbalance` | Detailed page controls, included records and calculations |
| Period-end income statement | `/accounting/report/finalcostbenefit` | Closing-period treatment and differences from general income statement |
| General ledger | `/accounting/report/bookoftotal` | Filter fields, account drilldown, totals and export behavior |
| General-account review | `/accounting/report/review/1` | Review purpose and validations |
| Account review | `/accounting/report/review/2` | Review purpose and validations |
| Accounting declarations | `/accounting/sheets/declarationsheet` | Declaration types, workflow, links to accounting and outputs |
| Remaining chart screens | Detail groups 1/2 and detail list routes | Setup fields, uniqueness/parent constraints, and use in documents |
| Settings/company profile | `/general/setting/setting`, `/general/setting/about` | Company settings, fiscal-year setup and edit permissions |
| User/role, organization units, audit logs, notifications | Not opened | Availability, access control, audit coverage, retention and workflows |
| Document archive | Not opened | Upload, metadata, access scopes, retrieval and retention |
| Cash/banking, payroll, personnel | Not located/opened in this pass | Whether those areas are available in the logged-in demo, fields and effects |

The top-bar “زیر سیستم ها” launcher was visible but was not used to infer modules. Payroll, bank reconciliation, cash flow, receipts/payments, transfers, tax filing and electronic invoice functionality are therefore **not confirmed** by this review.

## Requested areas that remain uninspected

| Area | Status |
|---|---|
| Journal-entry detail screen and posting/reversal/correction workflow | Not inspected |
| Opening balances, opening/closing entries, fiscal-year create/close/lock workflow | Not inspected |
| Cash accounts, bank accounts, bank transactions, receipts and payments | Not inspected |
| Bank reconciliation, cash flow and transfers | Not inspected |
| Payroll, personnel, salary/benefits, insurance, payroll tax, attendance, leave, travel, loans/advances, installments and payroll reports | Not inspected |
| User permissions, audit log, document archive, notifications and organizational units | Not inspected |
| Tax mapping, VAT/corporate-tax computation, electronic invoices and government submissions | Not inspected; no tax compliance claim can be made |

## Design takeaways for YouX

1. Keep the owner workflow simpler than an accounting ledger screen; Liyam’s visible account hierarchy, voucher screens and reports are accountant-oriented.
2. Keep date/number search and account-level drilldown available to advanced users without making those concepts mandatory in transaction entry.
3. Treat every Liyam-only workflow as a benchmark candidate, not a product or legal requirement. Do not copy its chart codes or sample data.
4. Before implementing posting/report parity, confirm YouX chart mappings, treatment of opening balances, fiscal-period controls, and journal rules with an accounting professional.
5. A second inspection pass is still needed for settings, period-end reports, account controls/undocumented entries, declarations, document archive, cash/banking, permissions/audit, and any payroll subsystem.
