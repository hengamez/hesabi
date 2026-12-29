# Proposed chart of accounts and mapping principles

Status: proposal only. No ledger accounts or mappings are approved/seeded. Do not post from this proposal.

## Design goals

- Separate stable account identity/code from Persian display name, user-facing transaction category, project and tax classification.
- Support a configurable multi-level chart: parent/group accounts are non-postable; leaf accounts can receive journal lines.
- Use account type and normal balance for controls/reporting; account code is not a semantic substitute for type.
- A category may map to an account only through a reviewed, effective-dated mapping. Each posted line snapshots mapping/version.
- Support subsidiary detail by party through subledger references. Avoid creating one GL account per supplier/customer unless an accountant requires it.
- Preserve company-wide, single-project and shared project allocation independently from GL account mapping.
- Never infer accounts for payment/receipt/refund/funding or taxes solely from a label.

## Candidate hierarchy (review required)

| Class | Candidate parent | Illustrative leaf concepts (not approved account codes) |
|---|---|---|
| Assets | Current assets | Cash on hand; each verified bank account; receivables control; recoverable VAT only where eligible; prepaid expenses; other current assets |
| Assets | Non-current assets | Equipment; accumulated depreciation (contra asset); software/intangible assets only if recognition criteria and policy are approved |
| Liabilities | Current liabilities | Trade payables control; accrued expenses; payroll payable; output VAT payable; founder/partner loan payable (separate from capital); other current liabilities |
| Liabilities | Non-current liabilities | Longer-term loans and other reviewed obligations |
| Equity | Equity | Share/capital contribution; retained earnings; current-period result; owner distributions if relevant to LLC legal form |
| Revenue | Operating revenue | Product/service revenue by reviewed line if management reporting needs it; sales returns/allowances contra revenue |
| Expenses | Operating expenses | Infrastructure; domains/subscriptions; software/tools; development; design/content; rent; marketing; professional services; bank fees; taxes/legal; other |
| Other | Non-operating/finance | Finance costs and other separately presented items only where appropriate |

Names above are examples for discussion, not Iranian official account titles, tax-deductibility decisions or journal mappings. Codes intentionally omitted until a qualified reviewer approves a specific taxonomy.

## Mapping record

Proposed `account_mapping` attributes: company, source type and source ID (category, transaction kind or tax class), target leaf account, dimensions, valid-from/valid-through, policy version, jurisdiction, source/approval reference, creator/reviewer, status, and superseded mapping ID. Enforce no overlapping active effective ranges for the same scope. At posting, snapshot the chosen mapping onto the journal line; later re-mapping never changes history.

## Approval checklist

- Confirm framework and official statutory/reporting account title catalogue.
- Confirm legal form, group code length/hierarchy and whether subsidiary detail is in GL or subledger.
- Confirm treatment for prepayments, subscriptions, equipment/software, founder loans/contributions, FX and bank fees.
- Confirm project-dimension rules and shared allocation rounding.
- Confirm tax-only bridge accounts and export mapping separately from statutory financial accounts.
- Obtain accountant approval and record source/version before creating a migration or posting engine.
