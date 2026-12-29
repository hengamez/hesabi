# Journal and posting rules

Status: target invariants and illustrative patterns, not approved account mappings. No posting engine should be implemented from illustrative entries until chart/policy approval.

## Lifecycle

`Draft → Review → Approved → Posted` with separate commands and permissions.

- Draft: incomplete facts allowed; no ledger effect.
- Review: system shows known/unknown data and financial meaning; asks for missing classification.
- Approved: owner accepts transaction facts. Still no ledger effect.
- Posted: accounting service validates policy mapping and open period then writes a complete balanced journal atomically.
- Rejected: preserve record and reason; return to draft if changed.
- Cancelled: allowed only before posting, preserving audit history.
- Reversal/correction: after posting, create linked, balanced reversal and, where necessary, replacement. Original is immutable.

## Posting gate

Before commit: authenticated authorized actor; company ownership; approved transaction; recognition date present where applicable; valid integer Rial amount; valid active/effective mappings; required account/contact/project and tax classifications resolved; accounting period open; no existing posting for source event; unique idempotency key; all generated lines valid; total debit equals credit. On any failure write no partial journal and report actionable reason. Store policy/mapping versions and source hashes.

## Illustrative patterns only

| Business event | Conceptual pattern | Blocking facts |
|---|---|---|
| Expense received, unpaid | Dr approved expense/prepaid/asset account; Cr trade payable | Nature, period benefit, payable account/mapping and tax status |
| Expense paid from company bank | Dr expense/asset or payable clearing; Cr bank | Recognition and whether invoice/obligation already posted |
| Founder pays company expense and explicitly requests reimbursement | Dr classified expense/asset; Cr founder payable | Must explicitly mark repayable; do not infer from payer alone |
| Capital contribution | Dr company cash/bank/asset; Cr approved equity account | Explicitly selected capital, legal company instrument/evidence |
| Income earned, unpaid | Dr receivable; Cr revenue (and tax liability where applicable) | Performance/recognition, tax category and invoice status |
| Receipt for prior receivable | Dr cash/bank; Cr receivable | Link to outstanding receivable and amount |
| Payment for prior payable | Dr payable; Cr cash/bank | Link to outstanding payable, account and settlement date |
| Internal transfer | Dr destination cash/bank; Cr source cash/bank | Both company-owned accounts, same currency or explicit FX policy; fee separated |
| Refund/credit | Reversal or contra entry linked to original, depending on original accounting and tax rules | Original transaction, full/partial amount, tax correction and fees |
| Opening balance | Balanced approved opening journal across accounts and designated equity/opening clearing | Verified account balances, effective date, support and accountant-approved offset |
| Closing | Approved period-end adjustment/closing entries with retained source | Accounting policy, review and reporting-period rules |

These patterns are conceptual only: the application must not select a ledger account, tax result or legal classification without approved mapping and known facts.

## Data and database enforcement

Proposed journal header: company, financial year, entry number/sequence, entry kind, recognition date, source links, status, description, policy version, reversal/replacement links, created/approved/posted actor and timestamps, idempotency key. Proposed line: account, debit Rial, credit Rial, contact, project, tax code/version, tax amount, memo and source-line reference.

Use non-negative debit/credit integer columns, require exactly one positive side per line, and use a deferred constraint trigger or single database posting function to verify sum(debits)=sum(credits) before a posted transition. Lock source transactions and relevant obligation balances to prevent races. Make posted headers/lines immutable using DB permissions/triggers, not only UI hiding. Ensure reversal idempotence and prohibit reversing an already reversed entry twice.

## Fiscal periods

Create a financial year with immutable start/end dates. For YouX internal reports, approved period is 1 Mehr to 31 Shahrivar; this is not a claim that tax periods use those dates. Prevent posting into closed/future periods except authorized controlled reopening with audit and policy. Store opening/closing entry type and cross-period references. Do not use unknown opening balances as zero.

## Correction history

No SQL `UPDATE`/`DELETE` of posted financial lines. Reverse the original with exact sign inversion, same original references and reason; replacement is a separate approved/postable entry. Preserve original attachments and audit linkage. Report original, reversal, replacement and net effect together. Corrections to tax invoices may require external invoice references/statuses; those rules remain unverified.
