# Accounting standards and baseline concepts

Research note dated 2026-12-29. This is a product-domain summary, not an accounting opinion. Verify the current Persian standard text and its effective date with the Audit Organization and a licensed Iranian accountant before posting or describing reports as compliant.

## Authority and scope

The Audit Organization of Iran is identified as the accounting-standard authority in the IFRS Foundation's Iran jurisdiction profile. That profile is old (last profile update shown as 2016), so use it to identify the authority, not to establish current company-specific applicability. It says separate financial statements use Iranian National Accounting Standards and describes IFRS adoption for listed entities/financial institutions, while its SME text is also dated. Source: [IFRS Foundation — Iran jurisdiction profile](https://www.ifrs.org/use-around-the-world/use-of-ifrs-standards-by-jurisdiction/view-jurisdiction/iran/). The [Audit Organization](https://audit.org.ir/) is the primary publication source; it was not fetchable by the research browser during this task.

## Relevant standard families to verify

| Subject | Candidate Iranian standard | Domain consequence | Applicability status for YouX |
|---|---|---|---|
| General financial statement presentation | Standard 1, Presentation of Financial Statements (revised 1397; verify current replacement/amendments) | Consistent comparative presentation, classification, disclosure and a complete set of statements | Likely baseline for a company preparing general-purpose statements; professional confirmation required |
| Cash flow | Standard 2, Statement of Cash Flows (revised 1397; verify current text) | Separate operating/investing/financing cash flows; cash movement is not profit | Likely relevant to a company report package; exact presentation to verify |
| Revenue | Standard 43, Revenue from Contracts with Customers | Recognition follows performance/contract substance, not simply receipt of cash | Effective-date and company applicability must be verified; secondary sources report mandatory date 1404/01/01 |
| Provisions/contingencies | Standard 4 | Recognition and disclosure for uncertain obligations/assets | Relevant only where such facts exist |
| Subsequent events | Standard 5 | Events after reporting date may require adjustment/disclosure | Relevant to year-end close |
| Accounting policies/errors | Standard 34 | Policy changes, estimate changes and error correction need traceable treatment | Important for correction history and comparative reports |
| Employee benefits | Standard 33 | Employee benefit obligations and expense recognition | Relevant if payroll/employee obligations are brought in; payroll is not MVP |
| Leases | Current lease standard (verify number/revision) | Multi-period rent can be more than a simple current expense | Do not classify automatically; prepaid/multi-period policy remains explicit |

Accessible secondary copies of Standard 1 describe the purpose and general presentation requirements: [Standard 1 text copy (revised 1397)](https://hesabgaranpishtaz.ir/wp-content/uploads/2023/12/1.pdf). This is not a substitute for the official edition. IFRS materials are not automatically a substitute for Iranian National Standards.

## General accounting architecture concepts

- **Double-entry:** each posted journal entry has one or more debit and credit lines, and total debits equal total credits in the functional currency. This is a core ledger design invariant and widely accepted practice; exact Iranian statutory format and approval requirements still require current primary-source verification.
- **Accrual vs cash:** recognition date, obligation/invoice date and settlement date are different facts. Keep them separate. This is required to avoid confusing expense/revenue with payment/receipt; the exact standard for each transaction determines recognition.
- **Financial statements:** a balance sheet/statement of financial position, income statement/performance, cash-flow statement, changes in equity and disclosures may form a complete package depending on the applicable standard and entity circumstances. Do not label a simplified app summary as the full statutory set.
- **Audit trail:** append-only posted journals with reversal/replacement and retained source evidence are strong operational controls. Never silently mutate posted records.
- **Year-end:** financial period boundaries are company-configurable and effective-dated. Iran's tax year and a company's approved accounting year must not be conflated. YouX has approved its internal fiscal period as 1 Mehr through 31 Shahrivar; confirm tax reporting periods separately.

## Practice versus mandatory rule

Balanced journals, a controlled chart of accounts, locked periods, unique document hashes, reviewer/approver trace, reconciliation, role separation and a reproducible export are recommended controls. Do not call any one of these an explicit statutory requirement unless the precise current regulation and scope are cited. Government output formats are separate from internal accounting schema.

## Required professional verification

Before implementation of a posting engine, obtain review of the currently effective Iranian standards that govern this LLC and specifically confirm revenue recognition, leases/prepayments, expense cut-off, estimates/provisions, related parties/founder funding, financial statement titles/disclosures and accounting period. Preserve the reviewed standard version/effective date in a policy register; never rewrite closed historical results when the policy version changes.
