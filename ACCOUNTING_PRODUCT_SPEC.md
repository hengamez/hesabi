# ACCOUNTING_PRODUCT_SPEC.md
# YouX Finance — Product & Engineering Specification

**Document status:** Product specification — Draft  
**Project:** YouX Finance  
**Date:** 2026-12-29  
**Primary language:** Persian (fa-IR)  
**Target market:** Iranian companies  
**Initial legal entity:** Limited Liability Company (شرکت با مسئولیت محدود)  
**Target coverage:** Full company accounting, implemented incrementally

---

# 1. Product Vision

YouX Finance is a Persian-first company accounting application designed to help small and growing businesses manage financial operations, accounting records, financial reports, and tax-related documentation.

The product must make financial management accessible to company owners who may not have professional accounting knowledge, while providing a reliable accounting foundation that can eventually support professional accountants and statutory reporting workflows.

The product must not be limited to expense tracking or cash-flow management.

The long-term goal is a complete accounting system with:
- Operational financial management.
- Invoicing and commercial documentation.
- Accounts payable and receivable.
- Double-entry accounting ledger.
- Financial statements and accounting reports.
- Tax classification and tax reporting preparation.
- Iranian electronic invoicing and commercial-books export adapters.
- Auditability, traceability, and data integrity.

The application should offer a simple experience for business owners without compromising accounting correctness.

# 2. Initial Business Profile

The initial product configuration must support the following company profile.

| Attribute | Initial decision |
|---|---|
| Business type | Company |
| Legal form | LLC / Limited Liability Company |
| Business activities | Services and software |
| Future revenue models | Software sales, licenses, subscriptions |
| VAT status | User-declared exemption for certain services; legal basis pending verification |
| Business model | Mixed service and software business |
| Employees | No current payroll employees; contractors and project collaborators |
| Internal financial year | 1 Mehr – 31 Shahrivar |
| Accountant availability | No accountant currently available |
| Accounting history | New company / starting from zero |
| Inventory | Physical inventory outside initial MVP |
| Currency storage | Integer Rial |
| User-facing currency | Explicit Rial or Toman |

Important:
- The internal financial year must not automatically be treated as the statutory tax year.
- The declared VAT exemption must not be applied globally to every company transaction.
- Software sales, software licenses, subscriptions, and services may have different tax treatments.
- All unresolved legal and accounting policies must remain explicitly unapproved.

# 3. Business Scope

## 3.1 Supported Revenue Models

The product must support four primary revenue types.

### A. Services

Examples:
- Product design.
- UX/UI design.
- Consulting.
- Software development.
- Project-based services.
- Maintenance and support services.

Required capabilities:
- Service catalog.
- Customer and contract association.
- Project association.
- Service invoice lines.
- Delivery and recognition dates.
- Partial and full settlement.
- Revenue classification.
- Tax classification per invoice line.

### B. Software Sales

Examples:
- One-time software product sales.
- Digital software products.
- Software delivered under a commercial agreement.

Required capabilities:
- Software product catalog.
- One-time pricing.
- Sales invoices.
- Customer and contract association.
- Delivery/acceptance evidence where applicable.
- Refund and cancellation linkage.
- Revenue recognition policy.

### C. Software Licenses

Examples:
- Perpetual licenses.
- Time-limited licenses.
- Named-user licenses.
- Enterprise licenses.

Required capabilities:
- License type.
- License duration.
- Effective start/end dates.
- Contractual usage rights.
- License invoice lines.
- Renewal or upgrade records where applicable.
- Revenue recognition policy based on the actual contractual obligations.

### D. Software Subscriptions

Examples:
- Monthly subscriptions.
- Quarterly subscriptions.
- Annual subscriptions.

Required capabilities:
- Subscription plans.
- Billing frequency.
- Start and end dates.
- Renewal dates.
- Cancellation status.
- Subscription invoice generation.
- Payment and outstanding balance tracking.
- Revenue recognition schedule.
- Refund and credit-note linkage.

Automated recurring billing and payment gateway integration are not MVP requirements.

## 3.2 Expenses

Support:
- Infrastructure and hosting.
- Domains and software tools.
- Design and development expenses.
- Contractors and professional services.
- Marketing and advertising.
- Office and administrative expenses.
- Bank charges.
- Taxes and legal services.
- Other operating expenses.

Expense categories must remain separate from accounting accounts and tax classifications.

## 3.3 Contractors

Contractors must initially be represented through the existing Contact/Party domain.

The product must support:
- Contractor identity and contact details.
- Service contracts.
- Project association.
- Invoice or payment evidence.
- Payable obligations.
- Partial and full settlements.
- Supporting documents.
- Tax-related evidence and classification.

Do not create a full Employee/Payroll module for the initial scope.

Do not automatically assume that every contractor payment is subject to the same withholding, insurance, or tax treatment.

## 3.4 Inventory

Physical inventory, warehouse management, manufacturing, BOM, and stock valuation are outside the initial MVP.

The system must not introduce stock accounting or inventory-related journal mappings merely because software products are supported.

# 4. Product Architecture

Maintain the existing modular monolith architecture.

Do not introduce microservices.

The product should have four bounded contexts.

## 4.1 Operational Capture

Responsibilities:
- Transactions.
- Invoices.
- Invoice lines.
- Contracts.
- Contacts.
- Projects.
- Settlements.
- Documents.
- Subscription and license records.

## 4.2 Ledger

Responsibilities:
- Chart of accounts.
- Financial years.
- Accounting periods.
- Journal entries.
- Journal entry lines.
- Opening balances.
- Posting.
- Reversal and replacement.
- Period close.
- Financial reports.

## 4.3 Tax and Compliance

Responsibilities:
- Tax facts.
- Tax classifications.
- Tax rule versions.
- Tax evidence.
- Accounting tax mappings.
- Official export mappings.
- Tax reports.
- Submission evidence.

## 4.4 Identity, Audit and Storage

Responsibilities:
- Company ownership.
- Authentication.
- Membership and permissions.
- Audit events.
- Document storage.
- Document access history.
- Backup and restore evidence.

These contexts should initially remain modules inside the existing Next.js/Drizzle application.

# 5. Current Technical Baseline

The current implementation is not a blank project.

Existing stack:
- Next.js 15.
- TypeScript.
- Drizzle ORM.
- PostgreSQL-compatible schema.
- PGlite for local development and demo.
- Better Auth.
- Persian-first RTL UI.
- Tailwind and shadcn-style components.

Environment isolation:
- Development: `.local-data/development/`
- Demo: `.local-data/demo/`
- Development port: 3000.
- Demo port: 3001.
- Future production: Neon PostgreSQL, Vercel, private R2 storage.

Existing database entities include:
- Company.
- Project.
- Category.
- Account.
- Operational financial account (cash/bank register; no opening balance or ledger mapping).
- Contact.
- Transaction.
- Allocation.
- Settlement.
- Audit event.
- Opening balance.
- Document.
- Bootstrap claim.
- Better Auth entities.

Existing user capabilities include:
- Owner setup and authentication.
- Company settings.
- Project and category management.
- Transaction creation and editing.
- Search and filters.
- Recognition date.
- Rial/Toman input.
- Project allocation.
- Review and approval.
- Attachments and hash warnings.
- Basic settlement capture.
- Create, rename, and deactivate operational cash/bank accounts.
- Create transfer drafts with explicit source/destination accounts and approve only when both are distinct and active in the company. This is an operational record, not ledger posting or a computed balance.

Important implementation gaps:
- No complete financial-year model.
- No accounting period close/lock.
- No journal-entry or journal-line implementation.
- No invoice and invoice-line model.
- No complete posting engine.
- No immutable posted ledger.
- No complete trial balance.
- No complete financial statements.
- No versioned tax rule engine.
- No official tax submission or commercial-books adapter.

Existing dashboard and reports must not be described as complete accounting statements.

Before implementing new functionality, inspect the actual repository and migrations. Do not recreate entities that already exist.

# 6. Core Domain Model

The following is the target logical model. It is not permission to create every table immediately.

## 6.1 Company and Organization

### Company
- id
- legalName
- displayName
- legalForm
- registrationNumber
- nationalId
- taxIdentifier
- baseCurrency
- timezone
- vatProfile
- policyVersion
- createdAt
- updatedAt

Unknown legal identifiers must remain nullable until verified.

### Shareholder
- id
- companyId
- contactId
- ownershipPercentage
- capitalCommitment
- contributionAmount
- contributionDate
- evidenceDocumentId
- status

Capital contribution and shareholder loan must remain separate concepts.

Do not automatically classify personal payments made by a founder as capital or company loans.

### CompanyMembership
- companyId
- userId
- role
- permissions
- status

Every query and write must be company-scoped.

## 6.2 Contacts

Use the existing Contact entity as the initial party directory.

Supported roles:
- Customer.
- Supplier.
- Contractor.
- Shareholder.
- Other.

A contact may have multiple roles.

Do not duplicate customers, suppliers, and contractors into unrelated party tables without a clear technical reason.

Legal and tax identifiers should only be captured when needed and verified.

## 6.3 Products and Services

### ProductService

Suggested fields:
- id
- companyId
- name
- description
- productType
- status
- defaultPrice
- currency
- unit
- defaultTaxClassificationId
- createdAt
- updatedAt

Product types:
- service
- software
- license
- subscription

The default tax classification is a suggestion only. Actual invoice-line classification must be independently stored and validated.

### PricingPlan

Suggested fields:
- id
- companyId
- productServiceId
- name
- price
- currency
- billingFrequency
- effectiveFrom
- effectiveTo
- status

Billing frequency:
- one_time
- monthly
- quarterly
- annual
- custom

Historical invoices must preserve the original price and plan snapshot.

## 6.4 Contracts

### Contract

Suggested fields:
- id
- companyId
- contactId
- projectId
- contractNumber
- contractType
- startDate
- endDate
- totalAmount
- currency
- paymentTerms
- status
- documentId
- createdAt
- updatedAt

Contract types may include:
- service
- software_sale
- license
- subscription
- contractor
- other

A contract is commercial evidence. It is not automatically a posted accounting entry.

## 6.5 Invoices

### Invoice

Suggested fields:
- id
- companyId
- invoiceNumber
- invoiceType
- contactId
- contractId
- projectId
- issueDate
- dueDate
- recognitionDate
- currency
- subtotal
- discountTotal
- taxTotal
- grandTotal
- status
- notes
- documentId
- createdAt
- updatedAt

Invoice types:
- sales
- purchase
- credit_note
- debit_note

Invoice statuses:
- draft
- review
- approved
- issued
- partially_paid
- paid
- overdue
- cancelled

The exact lifecycle and legal invoice requirements must be validated before implementation.

### InvoiceLine

Suggested fields:
- id
- invoiceId
- productServiceId
- description
- itemType
- quantity
- unit
- unitPrice
- discountAmount
- netAmount
- taxClassificationId
- taxRuleVersionId
- taxAmount
- grossAmount
- projectId
- servicePeriodStart
- servicePeriodEnd
- revenueRecognitionPolicy
- metadata

Item types:
- service
- software
- license
- subscription
- other

Financial totals must use integer Rial values.

Historical invoice-line values must not change when catalog prices or tax rules change.

## 6.6 Subscriptions

### Subscription

Suggested fields:
- id
- companyId
- contactId
- contractId
- productServiceId
- pricingPlanId
- subscriptionNumber
- startDate
- currentPeriodStart
- currentPeriodEnd
- nextBillingDate
- cancellationDate
- billingFrequency
- status
- createdAt
- updatedAt

Subscription statuses:
- draft
- active
- paused
- cancelled
- expired

A subscription represents a commercial relationship and service period.

It must not be treated as a payment or journal entry.

### SubscriptionEvent

Record:
- Activation.
- Renewal.
- Pause.
- Resume.
- Cancellation.
- Plan change.
- Refund.

Preserve event history.

Do not overwrite the history of previous subscription periods.

## 6.7 Revenue Recognition

### RevenueRecognitionSchedule

Suggested fields:
- id
- companyId
- invoiceLineId
- contractId
- recognitionPolicy
- periodStart
- periodEnd
- totalAmount
- recognizedAmount
- remainingAmount
- status
- policyVersion
- createdAt
- updatedAt

The system must distinguish:
- Invoice issuance.
- Cash receipt.
- Contractual service period.
- Accounting revenue recognition.

A subscription paid annually must not automatically become fully recognized revenue on the payment date.

Recognition must follow the approved accounting policy and the actual contractual performance obligations.

If the recognition policy is unknown or unapproved, the system must show a review requirement and must not silently generate a posted journal.

## 6.8 Transactions and Settlements

Continue using the existing Transaction and Settlement concepts where possible.

Rules:
- Revenue is not the same as receipt.
- Expense is not the same as payment.
- Invoice is not the same as settlement.
- A bank transfer is not revenue or expense.
- A refund must reference its original settlement.
- Partial settlement must be supported.
- Duplicate settlement links must be prevented.
- Overpayment must be prevented, including concurrent requests.

## 6.9 Accounting Ledger

### FinancialYear

Suggested fields:
- id
- companyId
- label
- startDate
- endDate
- status
- openedAt
- closedAt
- closedBy
- taxYearReference

Internal year initially runs from 1 Mehr through 31 Shahrivar.

The internal financial year must remain separate from the official tax-year model.

### AccountingPeriod

Suggested fields:
- id
- financialYearId
- periodNumber
- startDate
- endDate
- status
- closedAt
- closedBy

Closed periods must reject normal posting.

Reopening requires explicit authorization and audit evidence.

### Account

Evolve the existing account model.

Suggested additional attributes:
- accountGroupId
- parentAccountId
- normalBalance
- isPostable
- validFrom
- validTo
- status

Parent/group accounts are non-postable.

Only eligible leaf accounts can receive journal lines.

Do not seed an unapproved statutory chart of accounts.

### JournalEntry

Suggested fields:
- id
- companyId
- financialYearId
- accountingPeriodId
- entryNumber
- entryDate
- description
- sourceType
- sourceId
- status
- idempotencyKey
- reversalOfEntryId
- replacementEntryId
- postedAt
- postedBy
- createdAt

### JournalEntryLine

Suggested fields:
- id
- journalEntryId
- accountId
- contactId
- projectId
- description
- debitAmount
- creditAmount
- accountMappingVersionId
- taxMappingVersionId
- sourceLineId

Journal rules:
- Debit and credit must be non-negative integers.
- Exactly one side of a normal line must be positive.
- Total debit must equal total credit.
- Every entry belongs to one company and one open period.
- Every account must be valid and postable.
- Posting must be atomic.
- Posting must be idempotent.
- Posted entries are immutable.
- Corrections use linked reversal and replacement entries.
- No direct deletion or editing of posted history.

Database-level enforcement is mandatory. UI-only checks are insufficient.

Use a deferred database constraint trigger or an atomic posting function for cross-row balance enforcement.

## 6.10 Opening Balances

Opening balances must be entered through a controlled workflow.

Requirements:
- Account.
- Effective date.
- Amount.
- Source document.
- Verification status.
- Verified by.
- Verification date.
- Offset account/policy where applicable.

Opening balances must generate a balanced opening journal only after required information is verified.

Unknown values must remain `Not configured`.

Never convert missing opening balances into zero.

# 7. Chart of Accounts and Mapping

The chart of accounts must be configurable and hierarchical.

Separate:
- Account identity.
- Account code.
- Account display name.
- Transaction category.
- Project.
- Tax classification.
- Official export mapping.

A category must not automatically become an accounting account.

A category-to-account mapping requires:
- Effective date.
- Target leaf account.
- Mapping version.
- Reviewer.
- Approval status.
- Supporting policy or reference.

Historical posted entries must preserve the mapping snapshot used at posting.

The candidate chart in `chart-of-accounts.md` is a proposal only. It must not be treated as approved or seeded without qualified review.

# 8. Tax and Iranian Compliance

Tax must be a separate domain layer.

Do not implement tax as a single VAT percentage or a generic boolean `isTaxExempt`.

## 8.1 Tax Classification

Minimum conceptual classifications:
- taxable
- exempt
- zero_rated
- out_of_scope
- needs_review

These classifications must not be collapsed into one generic no-tax state.

Every exemption must have an explicit legal basis and supporting evidence where required.

The company's declared exemption for certain services must not automatically exempt:
- Software sales.
- License sales.
- Subscriptions.
- Other commercial activities.

Tax treatment must be evaluated for each relevant invoice line.

## 8.2 Tax Rule Version

Suggested fields:
- id
- jurisdiction
- taxType
- classification
- validFrom
- validTo
- publicationDate
- sourceAuthority
- sourceArticle
- sourceUrl
- sourceHash
- calculationMethod
- rateNumerator
- rateDenominator
- roundingMode
- taxBaseMethod
- status
- reviewedBy
- reviewedAt
- supersedesRuleId

No tax rate, deadline, threshold, or statutory rule may be hardcoded without an authoritative source and effective date.

## 8.3 Input VAT

The system must eventually support:
- Input VAT evidence.
- Eligibility assessment.
- Purchase line classification.
- Allocation between exempt and taxable activities where legally required.
- Non-creditable VAT.
- Reconciliation against accounting records.

Do not assume all input VAT is recoverable.

## 8.4 Income Tax Preparation

Support a future book-to-tax reconciliation workflow.

The accounting profit and taxable profit must remain separate concepts.

Expense categories alone must not determine tax deductibility.

Require evidence and reviewed rules.

## 8.5 Electronic Invoicing and Commercial Books

Implement separate versioned adapters.

Requirements:
- Official schema version.
- Source and version metadata.
- Field mapping.
- Validation.
- Unmapped field warnings.
- Persian encoding verification.
- Preview before export.
- Payload/file hash.
- Export history.
- Submission status.
- Receipt and error history.
- Manual submission workflow.

Do not invent official portal formats.

Do not automatically submit information to government systems.

A tax output must be labelled:

«تهیه‌شده از داده‌های ثبت‌شده؛ ارسال یا تأیید نهایی نشده است.»

# 9. Financial Reports

All formal accounting reports must be derived from posted journal entries only.

Operational reports may use approved operational records but must be clearly labelled as operational.

## 9.1 Operational Reports

- Pending review.
- Receivables.
- Payables.
- Cash and bank.
- Income and expense management.
- Contractor settlements.
- Project performance.
- Subscription status.
- Outstanding invoices.

## 9.2 Accounting Reports

- Journal book.
- General ledger.
- Account statement.
- Trial balance.
- Profit and loss statement.
- Balance sheet.
- Cash flow statement.
- Party statement.
- Project financial performance.

## 9.3 Report Controls

Every report must identify:
- Company.
- Financial year.
- Date range.
- Report basis.
- Source data status.
- Whether the report uses posted or operational data.

Unknown opening balances must not be represented as zero.

Reports must be reconcilable to the underlying journal entries.

# 10. User Experience

The application must remain Persian-first and RTL.

The business owner should not need to understand the entire accounting vocabulary to perform normal tasks.

UX principles:
- Use plain Persian for common financial operations.
- Show accounting details progressively.
- Make Rial/Toman units explicit.
- Keep invoice, receipt, payment, expense, and revenue concepts distinct.
- Show pending information rather than silently assuming values.
- Provide explanations when an action is blocked.
- Preserve source-document traceability.
- Provide clear status indicators for draft, review, approved, posted, and closed records.

The product should support a simple owner workflow and a more detailed accountant workflow in the future.

# 11. Security, Audit and Data Integrity

Mandatory requirements:
- Every query and write must enforce company ownership.
- Every sensitive action must have an authenticated actor.
- Audit history must be append-only.
- Posted accounting entries must be immutable.
- Attachments must be private.
- Document hashes must be preserved.
- Document access must be auditable.
- No cascade deletion of posted financial or compliance evidence.
- Environment separation must be enforced.
- Development and demo must never share data paths.
- Database constraints must protect financial integrity.
- Concurrency must be tested for settlement and posting operations.

Backup and restore must eventually cover:
- Database records.
- Private documents.
- Document hashes.
- Backup manifest.
- Restore validation.

# 12. Technical Financial Rules

1. Store canonical monetary values as integer Rial using BIGINT.
2. Never use JavaScript floating-point arithmetic for stored monetary calculations.
3. Convert Toman to Rial explicitly at input boundaries.
4. Preserve the original entered unit where needed.
5. Use explicit rational arithmetic and rounding policies for percentages.
6. Store database dates consistently in Gregorian format.
7. Render Jalali dates in the Persian UI.
8. Keep recognition date and settlement date separate.
9. Do not infer missing amounts, accounts, tax classes, projects, or opening balances.
10. Use database transactions and locks for financial operations.
11. All financial posting operations must be idempotent.
12. Never mutate posted accounting history.

# 13. Delivery Roadmap

Implementation must be incremental.

## Sprint 0 — Financial Integrity

Priority: Critical.

Complete:
- Settlement integrity.
- Full and partial settlement.
- Duplicate prevention.
- Concurrent overpayment protection.
- Refund linkage.
- Partial refund.
- Transfer source and destination accounts.
- Company-scope validation.
- Audit coverage.
- Browser E2E for critical financial workflows.

Acceptance criteria:
- One invoice with two payments produces one invoice obligation and two settlements.
- A transfer changes two cash/bank balances and does not create revenue or expense.
- Refund references the original payment.
- Overpayment is prevented even under concurrent requests.
- Duplicate settlement application is rejected.

Do not start ledger posting until these operational flows are reliable.

## Sprint 1 — Company and Accounting Setup

Implement:
- Legal company profile.
- Shareholders and capital records.
- Contact roles.
- Contractor records.
- Project and cost-center improvements.
- Financial-year metadata.
- Accounting-period model.
- Draft chart of accounts.
- Opening balance preparation workflow.

Do not activate unapproved account mappings.

## Sprint 2 — Invoicing and Product Catalog

Implement:
- Product/service catalog.
- Service and software products.
- One-time pricing.
- License records.
- Sales invoice.
- Purchase invoice.
- Invoice lines.
- Discounts and totals.
- Due dates.
- Credit notes and refunds.
- Contract association.
- Project association.
- Tax classification per invoice line.

Keep legal invoice submission outside this sprint.

## Sprint 3 — Subscriptions and Revenue Recognition

Implement:
- Pricing plans.
- Subscription records.
- Subscription periods.
- Renewal and cancellation events.
- Invoice generation workflow.
- Revenue recognition schedule.
- Contractual service period.
- Recognition policy version.
- Pending review for unapproved policies.

Automated payment collection is out of scope.

## Sprint 4 — Ledger Foundation

Implement:
- Financial years.
- Accounting periods.
- Account hierarchy.
- Journal entries.
- Journal lines.
- Effective-dated mappings.
- Draft/review/approved workflow.
- Balance validation.
- Source references.

## Sprint 5 — Posting Engine

Implement:
- Atomic posting.
- Idempotency.
- Database balance enforcement.
- Immutable posted records.
- Reversal and replacement.
- Period lock.
- Opening journal.
- Audit history.

Only approved mappings and policies may be used for actual posting.

## Sprint 6 — Accounting Reports

Implement:
- Journal book.
- General ledger.
- Account statements.
- Trial balance.
- Profit and loss.
- Balance sheet.
- Cash flow.
- Party statements.
- Project performance.

All formal financial reports must reconcile to posted journals.

## Sprint 7 — Tax Engine

Implement:
- Tax facts.
- Tax classifications.
- Tax rule versions.
- Tax evidence.
- Input VAT eligibility workflow.
- Exempt and taxable activity separation.
- Deductible/non-deductible workflow.
- Tax reporting preparation.
- Book-to-tax reconciliation.

Do not activate unverified rates or rules.

## Sprint 8 — Iranian Compliance

Implement only after obtaining and validating current official specifications:
- Electronic invoicing adapter.
- Commercial-books export adapter.
- Official account mappings.
- Official field mappings.
- Export preview.
- Validation.
- File hash and manifest.
- Submission and receipt history.

## Sprint 9 — Production Readiness

Implement:
- Backup and restore.
- Access control.
- Company membership and permissions.
- Document access audit.
- Bank reconciliation.
- Financial close workflow.
- Security review.
- Production readiness checklist.

No production migration or deployment without explicit approval.

# 14. Definition of Done

A feature is not complete merely because its UI works.

Every financial feature must include:
- Domain validation.
- Company-scope validation.
- Database integrity.
- Audit coverage.
- Appropriate permissions.
- Unit tests.
- Integration tests.
- Browser E2E where the workflow is financially important.
- Error and edge-case handling.
- Persian UI labels.
- Explicit handling of unknown or incomplete data.

Ledger features additionally require:
- Balanced journal validation.
- Atomic transaction behavior.
- Idempotency.
- Immutable posted history.
- Reversal/replacement behavior.
- Reconciliation tests.

Tax features additionally require:
- Authoritative source reference.
- Effective dates.
- Versioning.
- Review status.
- Evidence.
- Explicit distinction between missing, exempt, zero-rated, and out-of-scope classifications.

# 15. Open Decisions and Blockers

These items must remain open until supported by evidence or qualified review.

## Accounting
- Applicable accounting standards and their scope.
- Approved chart of accounts.
- Account mappings.
- Revenue recognition policies.
- Prepayments and deferred revenue.
- Software intangible asset recognition.
- Founder loans and capital contributions.
- Opening balances and supporting evidence.
- Financial close and reopening policy.

## Tax and Legal
- Exact legal basis for the declared service exemption.
- Tax treatment of each software sales model.
- Tax treatment of license sales.
- Tax treatment of subscriptions.
- VAT registration and filing obligations.
- Contractor tax and insurance obligations.
- Electronic invoice types and effective requirements.
- Commercial-books official schema and deadlines.
- Tax-year relationship to internal financial year.

## Product
- Whether recurring invoice generation should be automatic in a later phase.
- Whether payment gateway integration is required.
- Whether customers need a self-service portal.
- Whether multi-company support is required in the future.

No unresolved item should be silently converted into an approved system rule.

# 16. Non-Goals for the Initial MVP

Do not implement these unless separately approved:
- Physical inventory management.
- Warehouse operations.
- Manufacturing and BOM.
- Full payroll.
- Social insurance automation.
- Multi-currency accounting.
- Multi-company consolidation.
- Automatic government submission.
- AI-based automatic approval or journal posting.
- Unverified statutory chart-of-accounts seeding.
- Production database migrations without explicit approval.

# 17. Instructions for Codex

Before making changes:

1. Read this document.
2. Read `current-state.md`.
3. Read `accounting-domain-model.md`.
4. Read `implementation-roadmap.md`.
5. Read `journal-and-posting-rules.md`.
6. Read `chart-of-accounts.md`.
7. Read `iranian-tax-requirements.md`.
8. Read `tax-mappings.md`.
9. Inspect the actual repository schema, migrations, server actions, tests, and UI.
10. Identify the smallest safe implementation milestone.

Engineering constraints:

- Do not rewrite the existing application.
- Do not duplicate existing domain entities without a demonstrated need.
- Do not perform unrelated refactoring.
- Do not invent accounting or tax rules.
- Do not seed unapproved mappings.
- Do not use demo data in development.
- Do not change production resources.
- Do not run production migrations.
- Do not deploy without explicit approval.
- Preserve existing functionality and add regression tests.

For each sprint:
- Present the implementation plan.
- Identify affected files and schema.
- Explain migration implications.
- Implement only the approved scope.
- Run typecheck, lint, unit tests, E2E, and isolated build as applicable.
- Report changed files, test results, known limitations, and next recommended milestone.

Implemented operational milestone: cash/bank account register and transfer endpoint validation (migrations 0006–0007). Next: original-linked full/partial refund handling, then outstanding payable/receivable views. No verified account balances or journal entries are created by account setup or transfer approval.

Do not start ledger posting before the accounting policies and mappings are approved.
