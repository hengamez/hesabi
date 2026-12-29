# Financial reports

## Reports and their source of truth

| Report | Purpose / required grain | Source and controls | Status in YouX |
|---|---|---|---|
| Pending review | Owner action queue | Draft/review transactions, missing-field reasons, document availability; clearly not ledger balance | Basic workflow exists; completeness needs audit |
| Receivables/payables | Counterparty obligations and due/remaining value | Approved/posted originating event + linked settlement allocations; avoid treating unlinked cash as revenue/expense | Partial operational views, aging/due dates incomplete |
| Cash/bank position | Cash liquidity | Verified opening journal + posted bank/cash activity and reconciliation as-of date | Opening balance “Not configured”; no ledger balance claim |
| Income/expense management | Management performance by recognition date, category and project | Approved entries may be shown as operational summary only with label; final financial report must use posted journals | Existing dashboard/report summary is not complete ledger report |
| Trial balance | Account balances and equality of debit/credit | Posted journal lines only, by period/as-of, with opening/movement/closing balances | Missing: no journal engine |
| General ledger / journal book | Trace account movements and chronological entries | Posted lines, entry sequence, source, party, project, document link, reversal relationships | Missing |
| Income statement | Period performance | Posted accounts grouped by reviewed chart, comparative period and policy | Missing; must not derive from cash |
| Balance sheet / statement of financial position | Assets/liabilities/equity as of a date | Posted balances plus verified opening and approved closing adjustments | Missing; unknown opening is not zero |
| Cash-flow statement | Sources/uses of cash | Posted cash/bank journal lines classified operating/investing/financing; reconciliation to cash balances | Missing |
| Project report | Cost/revenue allocation | Posted journal line dimensions; allocation totals exactly reconcile to company totals | Current allocation/dashboard view is not a journal report |
| Account statement | Party or cash-account activity | Subledger/postings and linked settlement history | Missing complete account ledger |
| VAT report | Output/input tax by tax period and rule version | Invoice-line tax snapshots reconciled to posted VAT accounts, with exception list | Missing; no active tax rules |
| Corporate tax bridge | Book result to tax base | Account-level adjustments with legal reference, year/version and evidence | Missing and requires professional rule review |
| Payroll/insurance reports | Employee statutory data and balances | Payroll module/rule version/filing receipt | Out of MVP |
| Commercial-books export report | Validate books extract | Exact official schema adapter, mapped accounts, validation errors and manifest | Missing; official authenticated workflow uninspected |

## Common report filters

Company; fiscal period or custom Gregorian/Jalali date window; recognition vs settlement date; posted vs operational status (never conflated); account/category; project (company-wide, single, shared, unassigned); contact; document/tax status; currency; comparative period. Every report shows as-of cutoff and data source.

## Output requirements

- Show currency and unit; persist Rial integers. Use Jalali display with unambiguous calendar context.
- Explain whether numbers are cash movement, outstanding obligation, approved operational summary or posted ledger result.
- Drill down to journal/source/attachment, retaining audit/reversal trail.
- CSV includes documented schema version, unit, calendar dates, statuses, filters and export timestamp; no secrets/document public URLs.
- Unknown opening balances display “Not configured,” not 0. Unmapped tax/account rows appear as exceptions, not silently excluded.

## Report integrity tests

Trial balance debit=credit; GL sums equal trial-balance balances; statement closing cash agrees to cash/bank control accounts; P&L net result reconciles to equity/closing policy; project dimensions reconcile to company total; VAT report reconciles to tax accounts; report filters are inclusive/exclusive as specified and stable at period boundaries.
