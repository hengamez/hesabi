# Tax mapping design

No tax rate or account mapping is activated. Legal applicability and current official catalogs require accountant verification.

## Architecture

Tax is an independent domain layer over invoices/journal sources, not an export-only field and not hard-coded into categories. Keep separate:

1. **Tax fact**: seller/buyer, supply date, line, item/service code, place/category, invoice reference, amount and evidence.
2. **Tax classification**: taxable, exempt (specific legal basis), zero-rated if law defines it, non-taxable/out-of-scope, reverse/withheld or other verified case. Do not let one generic “no VAT” value collapse reasons.
3. **Rule version**: jurisdiction, tax type, effective period, rates/parameters, base, calculation/rounding, legal reference, applicability and reviewer status.
4. **Accounting mapping**: output/input/tax payable/receivable account mapping, effective dated, reviewed and snapshotted at posting.
5. **Official export mapping**: internal item/account/party fields to a named INTA schema version, separate from journal accounts.
6. **Submission evidence**: outbound payload/file hash, response/status/errors/receipt and resubmission history. No autonomous government submission.

## Minimum versioned rule fields

`id, jurisdiction, taxType, classification, validFrom, validTo, publicationDate, sourceAuthority, sourceArticle/circular, sourceUrl, sourceHash, calculationMethod, rateNumerator, rateDenominator, roundingMode, taxBaseMethod, deductible/creditable conditions, allowed invoice types, status, reviewedBy, reviewedAt, supersedesRuleId`.

Store amounts in integer Rials. Compute percentages with integer numerator/denominator and explicit rounding at documented line or invoice aggregation level. Preserve entered amount/unit and calculation snapshot. Do not use JS floating-point for tax. Exact behavior for currency precision and rounding must follow the cited effective tax rule.

## Mapping examples (not configured)

| Internal fact | External destination | State |
|---|---|---|
| Sales/service line | VAT output classification/rate and electronic invoice type/item service code | Open: exact YouX service codes and duty scope unknown |
| Purchase line | Input VAT credit eligibility, supplier invoice ID and evidence | Open: invoice validity/deductibility must be reviewed |
| Expense category | Corporate income-tax deductibility bridge | Open: category alone cannot determine deductibility |
| Journal account | Commercial-books official account title/code | Open: actual catalogue/schema not inspected in authenticated government portal |
| Payroll component | Wage tax and SSO base mappings | Out of MVP; legal rules and payroll scope unverified |

## Controls

- Require legal-basis reference for exemption/non-taxable decisions where applicable.
- Distinguish missing classification from zero tax.
- Surface expired, future, overlapping, unreviewed or missing rules as a blocker.
- Tax mapping changes affect only future eligible postings; historical posting and submission snapshots remain stable.
- Reconcile invoice tax totals to journal tax accounts and tax-period report; unmatched variance is an exception.
- Maintain audit event and reviewer for manual overrides, with reason and supporting file.
- Tax output should say “prepared from recorded data; not submitted/verified” until all legal and portal validation gates pass.
