# YouX Studio Finance — Technical Design

## Decision summary (superseded)
The original Supabase Free recommendation in this section was superseded by the later deployment clarification and provider comparison. See “Provider comparison and recommendation (reviewed 2026-12-29)” at the end of this document for the current recommendation: Neon + Better Auth + Cloudflare R2, subject to the listed approvals.

## Free-tier comparison (verified 2026-12-29)
| | Supabase Free | Neon Free |
|---|---|---|
| PostgreSQL | 500 MB/project; up to 2 active projects | 1 GB/project; 100 CU-hours/month; scales to zero after inactivity; 5 GB egress |
| Files | Supabase Storage 1 GB | Neon Object Storage 5 GB |
| Auth | Supabase Auth integrated; 50k MAU listed | Managed Better Auth up to 60k MAU listed |
| Inactivity | Project may pause after 7 days low activity | Compute suspends after 5 idle minutes; resumes on request; monthly CU quota can suspend compute |
| Backup/restore | Free plan should use regular logical `pg_dump` exports; platform daily backups are on paid plan; Storage objects are not included in database backup | Free includes 6-hour instant restore window (limited change history) and one manual snapshot; automated snapshot schedules on paid plans |
| Fit | Least glue for one founder app: auth + private files + database in same project; less headroom and pause risk | Higher free storage, low idle cost, but more integration/setup and short restore history |

Free-tier quotas/features can change. Recheck vendor pages before provisioning. Store originals locally as part of founder-run encrypted backups, not solely in hosted storage. Keep a documented export path for both `pg_dump` and object manifests/files.

## Stack
- Next.js App Router + TypeScript, server-rendered financial pages and server actions/route handlers.
- Tailwind + shadcn/ui (Radix). `dir="rtl"`, `lang="fa"`; Persian default. Use logical CSS properties and locale-aware number/date formatters. Isolate amount/date controls that need LTR rendering.
- PostgreSQL on Supabase; Drizzle ORM and SQL migrations (constraints, partial indexes, and database functions where appropriate).
- Supabase Auth. Server-side session validation; private Storage bucket; RLS enabled for application tables and storage objects. No service-role key in client bundle. Prefer user-scoped server requests; privileged server-only actions require narrow authorization checks.
- Zod validation, React Hook Form for draft/manual forms.
- Persian calendar formatting with `Intl.DateTimeFormat('fa-IR-u-ca-persian')`; store business date as PostgreSQL `date` representing Gregorian equivalent plus retain/display canonical Jalali input if audit policy requires it. No implicit local timezone conversion for date-only values.
- No AI dependency. Extraction/category suggestions behind interfaces and deterministic rules.

## Deployment / local development
Develop on Mac with Node 22, pnpm 10, Homebrew, and SQLite CLI available. Existing YouX Studio frontend is a separate Next.js 15 bilingual marketing repository with its own instruction to avoid adding a database; do not modify it. The Hesabi workspace is empty and is the appropriate isolated project location. No `psql` was found. Use Supabase CLI/local stack only if local service testing becomes necessary; cloud free project is not required for initial design. Avoid Docker unless local Supabase testing is explicitly needed. Host UI on a low-maintenance Next.js host only after selecting a provider; keep a documented single-provider deployment option. Never put financial data in client-side storage.

## High-level architecture
```mermaid
flowchart LR
  U[Founder · Persian RTL browser] --> N[Next.js UI · shadcn/ui]
  N --> A[Server actions / API · validation + auth]
  A --> P[(Supabase PostgreSQL)]
  A --> S[Private Supabase Storage]
  A --> R[Rules-based parser / categorizer]
  A --> L[Append-only audit events]
  P --> E[CSV / pg_dump export]
  S --> B[Encrypted local document backup]
```

## Database ERD
```mermaid
erDiagram
  COMPANY ||--o{ PROJECT : owns
  COMPANY ||--o{ ACCOUNT : defines
  COMPANY ||--o{ CATEGORY : maps
  COMPANY ||--o{ CONTACT : tracks
  COMPANY ||--o{ TRANSACTION : records
  TRANSACTION ||--o{ ALLOCATION : splits
  PROJECT ||--o{ ALLOCATION : receives
  TRANSACTION ||--o{ DOCUMENT : supports
  DOCUMENT ||--o{ DOCUMENT_DUPLICATE : matches
  TRANSACTION ||--o{ SETTLEMENT : has
  ACCOUNT ||--o{ SETTLEMENT : uses
  TRANSACTION ||--o| JOURNAL_ENTRY : posts_as
  JOURNAL_ENTRY ||--|{ JOURNAL_LINE : contains
  ACCOUNT ||--o{ JOURNAL_LINE : posts_to
  CONTACT ||--o{ JOURNAL_LINE : counterparty
  TRANSACTION ||--o{ AUDIT_EVENT : history
  USER ||--o{ AUDIT_EVENT : acts
  FISCAL_PERIOD ||--o{ JOURNAL_ENTRY : contains
```

## Schema (logical; amounts are integer Rials)
- `company(id uuid pk, legal_name, display_name, base_currency='IRR', timezone, created_at)`
- `user_profiles(user_id uuid pk references auth.users, display_name, role, active)`; role initially owner/operator.
- `projects(id, company_id, code unique per company, name_fa, active, is_general)` seeded General/Peyda/Taktik.
- `accounts(id, company_id, code, name_fa, account_type, parent_id, active, is_cash_account)`; stable ledger codes independent of category labels.
- `categories(id, company_id, name_fa, kind, default_account_id, active, sort_order)`.
- `contacts(id, company_id, kind: founder|partner|supplier|customer|other, name, phone/email optional, active)`.
- `transactions(id, company_id, kind, status: draft|needs_info|approved|posted|voided, transaction_date date nullable until known, amount_irr bigint nullable, entered_amount numeric nullable, entered_unit IRR|IRT nullable, description, category_id nullable, counterparty_id nullable, payment_status unpaid|partial|paid|not_applicable|unknown, source_message, due_date nullable, created_by, approved_by/at, posted_at, version, reversal_of_id nullable, created_at/updated_at)`; posted business fields immutable.
- `allocations(id, transaction_id, project_id, basis_points integer, amount_irr bigint nullable, note)`; unallocated is zero allocation rows; shared rows sum to 10,000 basis points.
- `documents(id, transaction_id nullable while draft, bucket_id, object_key, original_name, mime_type, size_bytes, sha256, uploaded_by, uploaded_at, captured_document_date nullable, document_kind nullable)` plus index on `(company_id, sha256)` via denormalized company_id; duplicate relationship table stores reviewed link decisions.
- `settlements(id, transaction_id, settlement_date, amount_irr, direction, cash_account_id, payer_contact_id nullable, reference, created_by)`; supports split payment and founder-paid expense.
- `fiscal_periods(id, company_id, start_date, end_date, jalali_label, locked_at)`; dates follow 1 Mehr through 31 Shahrivar and derive from a tested Persian calendar conversion library or explicit validated conversion routine.
- `journal_entries(id, company_id, transaction_id unique where applicable, entry_date, fiscal_period_id, status posted|reversed, memo, reversal_of_id nullable, created_at, created_by)`.
- `journal_lines(id, journal_entry_id, account_id, contact_id nullable, project_id nullable, debit_irr bigint default 0, credit_irr bigint default 0, line_no)`; exactly one debit or credit positive; entry totals equal; constraints/trigger plus posting function enforce balance and append-only update/delete rejection.
- `audit_events(id, company_id, actor_id, entity_type, entity_id, action, before_json, after_json, occurred_at, request_id)`; no mutation for posted records.
- `import_batches` and `import_rows` for CSV validation/duplicate review and traceability.
- `idempotency_keys` for upload/post requests.

### Monetary rules
Canonical storage is `bigint amount_irr`. Convert entered Tomans using exact multiplication by 10; reject fractions that cannot be represented in Rials. UI labels the unit at every amount input/display. Avoid JS floating-point for money; parse decimal strings and use integer/decimal-safe arithmetic. Allocation uses basis points; allocate rounded Rial amounts with deterministic remainder distribution and store the resulting exact allocations.

### Accounting policy assumptions requiring sign-off before posting engine
1. Recognition basis: when expenses/income become recognized (invoice date, service date, or payment date) and whether founder wants accrual accounting. Proposed default: explicit transaction/business date; posting an unpaid expense credits accounts payable.
2. Founder/partner contribution classification: loan/payable by default vs equity; must be chosen per funding event and not inferred.
3. VAT/tax fields: optional unknown until source document and policy; no legal advice/compliance claims.
4. Refund handling and account mapping; use linked reversal/credit and retain original.
5. Project allocation: expenses can remain unallocated; shared allocations require explicit percentages.
6. Rounding and currency conversion: no FX in MVP; Rial-only ledger.
7. Cash accounts opening balances: require founder-entered verified opening balances and effective date; dashboard should otherwise show “not configured”, never zero as an implied fact.

## Journal posting templates (illustrative; policy-configured)
- Cash-paid expense: Dr mapped expense, Cr company bank/cash.
- Unpaid expense: Dr mapped expense, Cr accounts payable (supplier contact).
- Company expense paid personally: Dr mapped expense, Cr payable to founder/partner (contact). A later reimbursement: Dr founder payable, Cr company bank. One expense recognition only.
- Income earned but unpaid: Dr accounts receivable, Cr income. Cash receipt: Dr bank, Cr receivable (or income only if policy recognizes on receipt; choose one policy).
- Transfer: Dr destination cash, Cr source cash.
- Founder loan/funding: Dr company bank, Cr payable to founder. Equity variant only after explicit classification.
- Refund/reversal: append exact reversed lines with sides swapped; replacement has new entry and links to original.

## User flows
1. **Manual entry:** Dashboard → New transaction → choose kind → fill known fields and unit → choose company/project/shared allocation → settlement state and payer/account → attach files → review plain Persian summary → Save draft or Approve/post.
2. **Message inbox (Phase 2):** Inbox → type Persian message/attach files → draft preview with known/unknown markers and rule suggestions → answer missing questions/edit → review summary → approve → posted confirmation.
3. **Personal payment:** Choose expense + “I paid personally” → select founder contact (or create) → expense category/project → payment date/account evidence → summary says company owes founder → approval.
4. **Correction:** Open posted transaction → Correct → enter reason and replacement fields → preview reversal + replacement → confirm; original remains visible with correction chain.
5. **CSV import:** Download template → select file → parse and validate → preview errors/duplicate candidates/conversions → resolve → commit batch → audit report.
6. **Document access:** Open transaction → authenticated download/view route checks permission → stream or short-lived signed URL; log access if needed.

## API boundaries
Server-only functions: `createDraft`, `updateDraft(expectedVersion)`, `attachDocument`, `getDocumentAccess`, `approveAndPost`, `reverseAndCorrect`, `importCsvPreview`, `commitImportBatch`, `exportTransactions`, `createBackupManifest`. Zod schemas validate all inputs. Posting and approval execute in a serializable transaction with idempotency and balance checks. Browser receives no service-role credentials.

## Backup, restore, migration
- Free plans are not an adequate sole backup. Nightly/weekly founder-run encrypted `pg_dump --format=custom` plus role/schema manifest; storage sync of original objects plus SHA-256 manifest to an encrypted local backup directory (for example `data/backups/YYYY-MM-DD/`). Keep at least 3 dated copies and one separate encrypted drive copy. Verify hashes.
- Restore runbook: create clean PostgreSQL project/local Postgres → restore dump → configure auth/storage secrets → upload objects from manifest → verify counts/hashes, balanced entries, and sample private reads → resume use. Do not overwrite the only backup.
- Standard PostgreSQL schema and migrations; no Supabase-only accounting logic. Storage adapter accepts bucket/key and can later move to S3-compatible storage. Export SQL/CSV and original files independently.

## Security and reliability
- Require authentication; no anonymous access. Owner-only initially; future roles least-privilege.
- Enable RLS on all company tables. Scope by company membership. Storage bucket private, policies tie object path to authorized company and related transaction. Signed URLs expire quickly.
- Validate file type by sniffed content plus allow-list, size cap and safe filename; random object key. Prevent public cache and path traversal. Hash before upload.
- CSRF-safe server actions, secure cookies, rate limits on login/upload, audit important reads/writes, secret redaction in logs.
- Database constraints for positive amount, valid status, balanced posting function, allocation totals, FK integrity, append-only triggers, unique hash advisory checks, and idempotency.
- Schema migration must run in staging/dev first and include rollback/forward-repair notes. Do not make destructive migrations without a verified backup.

## Test strategy
- Unit tests for Rial/Toman parsing/conversion, Persian date boundaries (1 Mehr/31 Shahrivar/leap years), basis-point allocation and remainder, classification rules, CSV UTF-8/quoting/validation, duplicate hash behavior.
- Database integration tests for journal balance, no one-sided lines, posting idempotency, founder-paid expense/payable mapping, transfer neutrality, reversal traceability, RLS isolation, private storage denial, and migration upgrade/restore.
- UI tests for RTL keyboard/forms, missing/ambiguous values, approval gate, project filters, document access, empty dashboard states, and Persian exports.
- Seed only non-production test fixtures; production dashboards never include dummy data.

## Entry design (clarified)
Structured entry is the default route and primary navigation action. Quick entry is a secondary route/action. Both call the same domain operation to create/update a `transactions` draft, `allocations`, `settlements`, and `documents`; both render the same editable review summary and call the same `approveAndPost` operation. The quick-entry parser is an optional adapter that produces proposed field values plus provenance; it does not own persistence or posting rules. Feature flagging quick entry off leaves the entire structured form operational.

### Structured form field model and conditional UI
Use a discriminated form schema keyed by transaction kind. Keep labels Persian and non-accounting; progressively disclose only these fields:

| Kind | Always shown | Conditional fields / post gate |
|---|---|---|
| Expense | date, amount+unit, description, category, allocation, counterparty, documents, notes | settlement selector; paid/partial reveals payer/account, payment date and amount; founder/partner payer creates payable-to-contact treatment; unpaid creates supplier payable under chosen recognition policy |
| Income | date, amount+unit, description, category, allocation, counterparty | received/partial/unreceived reveals company account/date/amount; unpaid can create receivable under recognition policy |
| Payment / receipt | direction, date, amount+unit, description, account, counterparty, documents | optional link to payable/receivable/transaction; if unlinked, require an explicit classification before posting |
| Transfer | date, amount+unit, source account, destination account, description | require two distinct company cash accounts; no category; no project allocation by default |
| Founder/partner funding | date, direction, amount+unit, contact, company cash account, description | required explicit loan/payable vs capital classification |
| Refund | date, amount+unit, direction/account, description, reason | link original transaction when known; unlinked refund remains draft pending classification/review |
| Payable / receivable | recognition date, amount+unit, description, counterparty, category if business activity, allocation | due date optional; settlement state; linked settlement later |

Shared fields are edited in one reusable component: date, amount, description, counterparty, category, allocation, documents, notes. Amount input parses decimal text safely, requires explicit IRR/IRT, converts IRT × 10 exactly, and displays canonical Rial equivalent before approval. Date picker shows Persian calendar with a clear Gregorian-neutral ISO value in the API. Project picker includes “نامشخص/هنوز تخصیص نداده‌ام”. Shared allocations use repeatable rows and a total percentage indicator; approval is blocked until 100.00%.

### Shared draft and approval workflow
`createDraft` accepts either structured values or a quick-entry proposal and returns the same draft DTO. `updateDraft(expectedVersion)` validates business rules but permits unknown fields in draft state. `approveAndPost` revalidates server-side against the selected accounting policy, writes journal entry/lines and audit event atomically, and rejects unresolved required fields. Provenance (`manual`, `quick_entry_rule`, later optional local model) is stored per populated field so user confirmation is traceable. Suggested/extracted data never posts automatically.

## Privacy, local control, portability, and backup trade-offs
Supabase Free means transaction data and documents reside with a third-party hosted service. TLS and private bucket/RLS controls reduce access risk but do not make the data local-only or remove provider/region/legal exposure. Supabase project admins and anyone with leaked privileged credentials can access data. Keep secrets server-side, enforce least privilege, and use a strong owner account with MFA where available. Do not put documents in public buckets or expose permanent URLs.

Independent backups improve recoverability and portability but create another copy of sensitive data. The founder must encrypt backup media, control access, and test restores. Free-tier platform backup/restore is limited; therefore application exports alone are not sufficient unless database and object files are both included and checksummed. Backup procedure is a required pre-production deliverable, not a later enhancement.

Portability plan: standard PostgreSQL schema/migrations; `pg_dump` custom-format export; CSV export for user review; object manifest containing storage key, original name, metadata and SHA-256; separate object download/upload tool; documented restore into vanilla PostgreSQL plus any S3-compatible private storage. Keep Supabase Auth coupling in a small adapter and maintain an exportable owner identity mapping. No accounting logic depends on Supabase-specific APIs. A future move to Neon still needs a replacement for Supabase Auth/storage policies, so the portability cost is moderate rather than zero.

## Proposed MVP implementation sequence (before major implementation)
1. **Policy decisions and design lock:** confirm the accounting questions below; settle opening balance and account/contact seed rules; define backup destination and restore owner. No posting engine until decisions that affect entries are settled.
2. **Foundation:** create isolated app in Hesabi (leave existing YouX repos untouched), Persian RTL shadcn shell, auth, Supabase project configuration, environment validation, migration workflow, company/projects/contacts/accounts/categories seed migration.
3. **Draft domain and structured form:** implement shared transaction schema, conditional Persian form, amount/date handling, draft save/edit, validation messages, and list/search/filter. Quick entry is out of this milestone.
4. **Private documents:** uploads, SHA-256 duplicate warnings, metadata, authenticated view/download, multiple attachments, and verified local encrypted export/backup of database plus objects.
5. **Accounting engine and approval:** implement approved posting templates from signed-off policies; append-only journal, balance constraints, correction/reversal, audit trail, founder/partner obligations.
6. **Dashboard and reports:** derive cards and project/month summaries from posted ledger data; configure opening balances explicitly; implement empty states and reconciliation checks.
7. **CSV portability:** versioned template, full preview/validation/duplicate review, filtered export, restore/export documentation.
8. **Optional quick entry:** deterministic Persian parser and secondary inbox with provenance, missing-field questions, and same shared draft/review flow. It remains independently switchable.
9. **Release verification:** run financial/database/RLS/document/RTL/restore tests and verify free-tier budget/limits. No paid AI service or external AI dependency.

## Architecture revision: local-first ownership (superseded by hosted deployment)
The recommendation is now **local SQLite + Drizzle + private local document storage**, with no Supabase dependency. Supabase Free remains a comparison option only and must not be provisioned or introduced without explicit user approval.

### SQLite + Drizzle vs Supabase
| Requirement | Local SQLite + Drizzle | Supabase Free |
|---|---|---|
| Data control/privacy | Database and originals stay on the Mac; no hosted copy by default. Local OS account, disk encryption, and app authentication are the trust boundary. | Data and files reside with a third-party hosted provider. Private buckets/RLS help control access but do not provide local-only ownership. |
| Offline use | Full read/write operation offline. | Requires internet and an available hosted project. |
| Cost/limits | No service quota or subscription. Uses local disk. | Free quotas and inactivity pauses apply; limits/features can change. |
| Operational effort | Founder owns app startup, OS/device security, updates, and backup automation. SQLite needs no database server. | Less database operations; provider manages the service, but access, availability, billing limits, and provider configuration remain dependencies. |
| Concurrency | Excellent for a single founder and modest local use. SQLite has one writer at a time; use WAL and short transactions. | Better fit for concurrent multi-user/remote access. |
| Backups | Direct, consistent local database backup plus document copy; two encrypted drives can be independently verified. Both can still be lost/damaged if procedures are neglected. | Provider backup availability depends on plan; storage objects need a separate backup. A separate export is still required for independence. |
| Portability | SQLite database file, SQL migrations, CSV, and ordinary file tree are easy to copy. Drizzle keeps schema explicit. | PostgreSQL `pg_dump` is portable, but Supabase Auth and Storage policies require migration work. |
| Auth/files | Implement small local authentication and private file-serving layer; rely on macOS account/disk encryption and app-level authorization. | Integrated Auth and Storage save setup work, with a hosted trust boundary and provider-specific policies. |

For this founder-only local app, SQLite’s single-writer model is an acceptable trade-off. If remote or simultaneous multi-user access later becomes necessary, revisit hosted PostgreSQL as an explicit architecture change. SQLite is not a substitute for encrypted backups or device security.

### Local deployment and document security
- Next.js + TypeScript runs on `127.0.0.1` only by default. Bind address must be explicit and startup should fail closed if configured for a public interface. No cloud deployment is part of MVP.
- SQLite lives under an app-controlled data directory outside the source repository; use WAL mode, foreign keys, busy timeout, and short write transactions. Apply schema migrations from Drizzle in order and keep migration records.
- Store documents under a private data directory organized `documents/<fiscal-year>/<month>/<random-id>`. Never expose filesystem paths or static/public URLs. Authenticated server handlers authorize each view/download and stream bytes. Use safe generated filenames for storage and preserve original names in metadata.
- Require a local login/passphrase (argon2id/scrypt password hash), secure HttpOnly SameSite cookies, CSRF protections for mutations, and a local-only listener. Rely on macOS FileVault for at-rest device protection; application document encryption can be added only if recovery/key management is designed. Do not claim that local storage is automatically encrypted merely because it is local.

### Local backup and restore
- Automated scheduled backup runs while the app/Mac is available. Create a consistent SQLite snapshot using SQLite online backup API or `VACUUM INTO` (do not copy a live WAL database casually), then copy the database snapshot, migration manifest, app configuration without secrets, and every original document to the connected encrypted backup drive.
- Generate a manifest with backup time, schema version, database SHA-256, file paths/sizes/SHA-256 hashes, and completion status. Verify copied hashes and SQLite integrity. Report success/failure visibly in the app.
- The second encrypted drive is updated when connected; mark the copy as current/stale and verify it independently. Do not claim two-drive protection until both copies have passed verification. Retain dated generations and never overwrite the only verified backup.
- Restore procedure: install/open the app on a trusted Mac; copy a chosen dated backup into a new data directory; verify manifest hashes and `PRAGMA integrity_check`; apply only forward migrations if needed; validate journal balance and document links; then switch the app to the restored directory. Preserve the source backup unchanged until verification is complete.
- Cloud backup is optional and not required. The export format remains documented: SQLite snapshot + schema/migration version + CSV exports + document tree and manifest.

## Confirmed accounting policies
1. Recognition and settlement are distinct. Expense recognition uses invoice date or receipt/service date as selected and recorded; income recognition uses earned/delivery date. Every settlement has its own date and amount. No payment-date default for recognition.
2. Prepaid or multi-period expenses are flagged as `classification_required`; require explicit user classification and do not auto-amortize or immediately recognize according to an invented policy.
3. Founder/partner funding must explicitly select `loan_payable` or `capital_contribution`; block approval while unknown.
4. Dashboard cash/bank balances require verified opening balances with effective dates. Before configuration, show “Not configured”, not zero.
5. Unlinked payments/refunds remain drafts until linked or explicitly classified. Never map an unclassified movement to income/expense.

## Updated schema notes
Add `recognition_date` (required for posting business activity), `recognition_basis` (`invoice_date|received_date|earned_date|delivery_date|other_confirmed`) and `settlement_date` per settlement. Add `classification_required` plus `classification_note` for prepaid/multi-period or ambiguous items. Add `funding_classification` (`loan_payable|capital_contribution`, nullable in draft, required before posting funding). Add `opening_balances` (`cash_account_id`, `amount_irr`, `effective_date`, `verified_by`, `verified_at`, `source_note`) with an audit event; the UI derives “Not configured” if no verified opening balance exists. Posting must reject unlinked, unclassified payment/refund drafts.

## Finalized MVP implementation plan
1. **Local foundation:** create the isolated Next.js + TypeScript app in Hesabi, bind localhost by default, Persian RTL shell and shadcn/ui, local auth, environment/data-directory setup, SQLite + Drizzle migrations, and repository ignore rules for database/documents/backups.
2. **Company setup:** migrations and seed data for YouX Studio, General/Peyda/Taktik, contacts, ledger accounts, user-facing categories and mappings. Add explicit opening-balance setup with verification and “Not configured” dashboard state.
3. **Shared draft domain:** implement transaction types, integer Rial/explicit Rial-Toman conversions, Persian date handling, recognition/settlement separation, allocation and status validation, audit events. Keep drafts editable with unknown fields.
4. **Primary structured form and list:** Persian conditional form, approachable summary/review, draft save/edit, list/search/filters, and approval gate. Quick entry is not required for this milestone.
5. **Private documents:** multiple uploads, safe local storage, metadata/hash duplicate warning, authenticated streaming, fiscal year/month folders, and storage integrity checks.
6. **Approval and accounting engine:** implement only confirmed posting mappings; balanced append-only journal, idempotent posting, founder payable vs capital contribution, unpaid AP/AR, linked settlements, transfer neutrality, and reversal/correction audit trail.
7. **Dashboard and reporting:** real posted totals, configured cash/bank balances, founder/partner amounts owed, unpaid obligations, pending approvals, monthly/project summaries, and clear empty/unconfigured states.
8. **CSV portability:** documented versioned CSV, preview/validation/duplicate warnings, filtered export, and import audit records.
9. **Automated two-drive backup/restore:** scheduled verified snapshots, drive status, manifest, retention, restore runbook, and a restore rehearsal before routine use.
10. **Optional quick entry:** separate Persian text-and-attachment path using deterministic rules only; produces a proposed shared draft with provenance/missing-field questions and same approval workflow. No paid/cloud AI dependency.

## Remaining decisions requiring approval before implementation
No additional accounting policy decision blocks the design or the first local foundation/form milestones. Before the accounting engine, confirm the exact chart-of-accounts mapping and whether taxes/VAT are tracked as separate fields/accounts in the MVP (default proposal: store only values explicitly provided by a source document and keep tax classification manual). Before automated backups are enabled, confirm preferred backup schedule and retention (proposed: nightly when the Mac and first drive are available, and update the off-site drive whenever connected; retain 30 daily snapshots plus 12 monthly snapshots if capacity permits). These choices do not require delaying local UI and draft implementation.

## Architecture revision: Vercel + Supabase production (superseded by provider comparison below)
At the time this section was written, the proposed direction was a web application deployed to Vercel, backed by Supabase PostgreSQL, Supabase Auth, and a private Supabase Storage bucket. The newer provider comparison below supersedes this recommendation. SQLite is not used in production. Local development runs on macOS and must use a separate Supabase development project (or a local Supabase stack) with its own database, Auth users, and Storage bucket. Vercel production variables point only to production resources; Preview/development environments point only to development resources. Never use production financial records in development by default.

### Revised architecture and data flow
```mermaid
flowchart LR
  U[Founder browser · Persian RTL] --> V[Vercel · Next.js + shadcn/ui]
  V --> A[Server actions / Node route handlers · auth + validation]
  A --> D[Drizzle · Supabase PostgreSQL]
  A --> H[Supabase Auth · cookie session]
  A --> S[Supabase Private Storage]
  D --> J[Balanced journal + immutable audit history]
  A --> X[Rules-only optional quick entry]
  D --> B[Independent database export]
  S --> C[Independent object export + checksum manifest]
  B --> R[Encrypted backup destination]
  C --> R
```

1. Browser submits a structured form or optional quick-entry draft to a Next.js server action/Node route.
2. Server validates the Supabase Auth session, Zod/domain schema, company authorization, and expected draft version.
3. Drizzle writes business records to PostgreSQL; accounting posting, balance validation, and audit history run atomically in a database transaction/SQL function.
4. Upload is authorized server-side; the browser uploads directly to the private Storage bucket using a short-lived signed upload capability, or a route streams small files within tested platform limits. The database stores only object key and metadata.
5. Document viewing/download requires authenticated authorization. Generate short-lived signed URLs only after checking transaction/company access; never persist or expose permanent public URLs.
6. Production and development use separate projects, buckets, credentials, and environment scopes.

### Supabase Free limitations and upgrade cost
Current official pricing/docs checked 2026-12-29: Supabase Free lists 500 MB database, 1 GB Storage, 5 GB egress, 50,000 MAU, and two active projects; Free projects may pause after about one week of low activity. Free includes no automatic downloadable daily backups; database backups do not include Storage objects. Thus Free is suitable for development and an early controlled MVP, but it is not a sufficient production recovery plan by itself.

Supabase Pro currently starts at $25/month for the first project, includes 8 GB database disk (overage listed at $0.125/GB), 100 GB file storage (overage $0.0213/GB), 250 GB egress (overage $0.09/GB), and daily database backups retained 7 days. Additional projects start at $10/month. A separate production and development project may therefore make the baseline higher than a single project, depending on which project is paid and current billing details. Storage objects are not included in those database backups. Point-in-time recovery is an additional paid feature (pricing shown starting around $100/month for 7-day retention on current docs). These are current list figures and must be rechecked before provisioning; taxes, region/compute/add-ons, Vercel costs, and future price changes can alter total cost.

Production can technically run on Free, but only with acceptance of inactivity pausing, tighter quotas, and independently operated backups. Because this is financial data and a browser product expected to be available, recommend using Free for isolated development and selecting a paid production plan before launch if the app’s availability/backup needs exceed Free guarantees. This is an explicit cost decision, not an automatic upgrade.

### Vercel compatibility and database connections
- Use Next.js Node.js runtime for Drizzle/database routes and file authorization. Vercel Functions are stateless/ephemeral; do not write uploads or database files to local filesystem. Current docs list a 4.5 MB request-body limit by default, so large receipts must upload directly to Supabase Storage using a short-lived signed upload flow (or be explicitly constrained). Do not proxy large files through functions.
- Use Supabase transaction-mode pooler for serverless Postgres connections. Keep driver pool size small (often 1 per function instance), disable prepared statements when required by pooler, use SSL, and avoid a long-lived direct database connection per invocation. Drizzle migrations run from a controlled CI/release command with a direct/non-pooled connection, not during every Vercel function startup.
- Use one Vercel region close to the Supabase project region to reduce latency. Do not use Edge runtime for database operations unless the driver path is explicitly validated.
- No SQLite or persistent local disk assumptions in production. Use environment variables only on server code; `NEXT_PUBLIC_` can contain only Supabase URL and publishable key, never database URL/password, secret/service-role key, signing secret, or backup credentials.

### Environment isolation
- `development`: separate Supabase project and private bucket; local `.env.local` ignored by Git; fake/test accounts and synthetic data only.
- `preview`: use a dedicated non-production project/bucket or isolated Supabase preview branch with explicit lifecycle and retention; never default to production URL. Verify env mapping on every deployment.
- `production`: separate Supabase project and bucket, Vercel Production environment only, least-privilege secrets. Disable or guard destructive seed/reset endpoints.
- Add an environment identity check at startup and before migrations/uploads (expected project ref/environment marker) so cross-environment misconfiguration fails closed.

### Security model
- Supabase Auth cookie-based SSR session with secure, HttpOnly, SameSite cookies; MFA enabled for owner where available. Enforce authorization on server for every company/transaction/document operation.
- RLS enabled on all exposed tables and `storage.objects`. Use company-membership policies, deny anonymous access, and test both database and bucket policy behavior. Service-role/secret keys bypass RLS: never send them to browsers; preferably use user-scoped access for routine operations and isolate privileged server tasks with explicit least-privilege checks.
- Private bucket only; object keys are random and do not encode sensitive names. Restrict MIME types and file size, validate file signatures, hash before/after upload, and retain original bytes/name in protected metadata. Signed URLs expire quickly and are created only after authorization.
- Posted entries are immutable through app permissions and database triggers; corrections append reversal/replacement entries and audit events. Journal balance and integer Rial constraints are database-enforced.
- Auth/email logging, application logs, analytics, and error reporting must not capture transaction descriptions, document contents, or secrets. No cloud AI processing.

### Independent backup and restore for database + documents
Supabase-managed database backup is not a full application backup because it excludes Storage files. Maintain independent exports:
1. A scheduled backup job in the controlled release/operations environment uses `supabase db dump`/`pg_dump` for schema and financial rows; encrypts the dump locally before transfer and records project ref, schema migration version, timestamp, and SHA-256.
2. A separate authenticated storage backup job enumerates the private bucket, downloads every object, and writes a manifest of key, original name, MIME, size, transaction ID, and SHA-256. Verify each downloaded file hash. Do not rely on DB backup metadata alone.
3. Copy encrypted database dump, object archive, manifest, and migration source to two independently encrypted destinations (recommended: the external drive attached to the Mac and the second physically separate encrypted drive). Cloud backup is not mandatory. The external drives are offline from the production provider after backup where practicable.
4. Keep dated generations, retention configuration, backup status alerts, and a periodic restore rehearsal. A success status requires both DB and object exports to verify; show stale/failed state otherwise.
5. Restore into a new Supabase project (or compatible PostgreSQL + S3-compatible private storage): restore database, apply/verify migrations, recreate private bucket/policies/auth configuration, upload files from manifest, compare hashes/counts, verify document links, test auth/RLS, and run journal-balance checks. Do not overwrite the only verified backup or restore directly over production as the first recovery step.
6. Supabase Free has no included automated daily backup; the independent job is mandatory for any real financial production data. Confirm where a scheduled job runs (Mac while awake, or a controlled CI/hosted scheduler) and protect its credentials. If it runs on the Mac, it must report missed runs and require the Mac/network to be available.

### Drizzle migrations and release safety
- Commit ordered SQL migrations and a migration journal. Drizzle ORM handles application queries; migration execution is a separate controlled task.
- Run migrations against isolated development first, then preview/staging with representative synthetic data. Take and verify a pre-migration dump before production changes.
- Production migration command runs once per release from a controlled job using a direct/non-pooled connection, with a migration lock. Do not run DDL from serverless cold starts.
- Prefer additive/expand-and-contract migrations; no destructive column/table removal until deployed code no longer reads it and a verified backup exists. Include rollback/forward-repair notes. Stop deployment on migration failure and preserve old application compatibility where possible.
- Test `PRAGMA` concepts do not apply; use PostgreSQL constraints, transaction behavior, and RLS integration checks.

### Confirmed accounting policies retained
Recognition date is the actual business date, separate from settlement dates. Prepaid/multi-period expenses require explicit classification. Founder/partner funding requires explicit loan vs capital choice. Opening balances need verified values and effective dates; otherwise show “Not configured.” Unlinked payments/refunds remain drafts until linked or explicitly classified. All amounts are integer Rials with explicit Rial/Toman conversion. Posted journals are balanced and immutable with append-only corrections/audit history.

## Remaining decisions for architecture/deployment approval
The architecture can proceed without adding more accounting assumptions. Before provisioning or implementation, approve:
1. **Production Supabase plan:** use Free initially with independent backup operation and known pause/quota limits, or budget for Pro before launch. Current Free is not an availability/backup guarantee.
2. **Vercel plan and cost boundary:** Hobby vs Pro, including whether this internal finance app is eligible under current Vercel terms and what monthly budget is acceptable.
3. **Development/preview isolation:** separate Supabase development project and whether Vercel previews use that same non-production project or a separate preview branch/project.
4. **Backup scheduler and cadence/retention:** Mac-based scheduled job (requires Mac awake/network) or a controlled CI/scheduler, plus retention and alerts. Backup files themselves remain on the two encrypted drives as requested.
5. **Chart of accounts and tax/VAT fields:** confirm exact ledger mapping and whether tax is manually recorded as a distinct amount/account in MVP; proposed default is only to store source-explicit values and require manual classification.

## Provider comparison and recommendation (reviewed 2026-12-29)

### Alternatives

**Option A — Neon PostgreSQL + Drizzle + Better Auth + Cloudflare R2**
- Neon hosts production and development PostgreSQL in separate projects. Use Neon Launch for production if cost/availability expectations require avoiding Free quota suspension; Neon Free for development. Drizzle uses ordinary PostgreSQL and migrations.
- Better Auth is an open-source application authentication library backed by PostgreSQL through Drizzle. It is not a separate hosted auth bill. The application owns configuration, session security, recovery/MFA/passkey policy, and any transactional email integration. Auth data is ordinary database data and can be migrated with the database.
- Cloudflare R2 hosts documents in private buckets. The app authorizes each object operation and issues short-lived presigned URLs. R2 credentials are server-only. This gives object storage independent from the database vendor but requires application-side authorization because R2 does not supply Supabase-style row policies.

**Option B — Supabase PostgreSQL + Drizzle + Supabase Auth + Supabase Private Storage**
- Supabase supplies PostgreSQL, hosted authentication, and private object storage in one project. Drizzle connects to PostgreSQL; Auth and Storage use Supabase APIs. Private Storage access can be governed with policies evaluated against the signed-in user.
- Fewer integrations and less application-owned auth/storage infrastructure, but more provider-specific Auth and Storage policy behavior to replace in a migration.

### Monthly cost model (USD, before taxes; recheck before provisioning)
Assumptions: one low-traffic production app and one isolated development environment; Vercel is used for a business/internal LLC product; database and files stay below free quotas initially; backups are exported to already-owned encrypted drives. No paid AI service.

| Cost component | Option A | Option B |
|---|---:|---:|
| Vercel production hosting | Pro starts at $20/month. Hobby is limited to personal/non-commercial use, so do not budget Hobby for YouX Studio production. Pro currently includes $20 of usage credit; actual extra usage may add cost. | Same: $20/month starting Pro baseline. |
| Production PostgreSQL | Neon Free $0 but 100 CU-hours/month, 1 GB/project and 5 GB egress; unsuitable as a dependable production guarantee. Neon Launch is usage-based. Neon currently advertises an estimated ~$16/month for a side-project/MVP profile, not a fixed subscription or quote. | Supabase Free $0 but 500 MB DB, inactivity pause risk, and no included automatic backups. Supabase Pro starts at $25/month for first project. |
| Development PostgreSQL | Separate Neon Free project: $0 within its per-project quota. | Separate Supabase Free project: $0 within quota. A second paid project starts at $10/month if paid tier is required there. |
| Auth | Better Auth license: $0. Add email delivery cost only if selected; cost depends on provider and volume. | Included in Supabase project tier; MAU overage may apply on paid tier. |
| Private files | Cloudflare R2 Standard: 10 GB-month, 1M Class A and 10M Class B ops per month included, Internet egress free. New pay-as-you-go subscriptions from 2027-01-01 list $0.0185/GB-month overage. | Supabase Free includes 1 GB file storage and 5 GB egress. Pro includes 100 GB storage and 250 GB egress; listed overages are $0.0213/GB and $0.09/GB respectively. |
| Independent backups | No separate provider fee when exported to existing drives; operator time and drive purchase/replacement are outside this estimate. | Same. Provider backups do not cover Storage objects. |
| Indicative baseline for production + development | **~$36/month** using Vercel Pro ($20) + Neon Launch estimated usage (~$16) + Neon Free dev + R2 within free allowance + Better Auth. Could be lower/higher as usage differs. | **~$45/month** using Vercel Pro ($20) + Supabase Pro production ($25) + Supabase Free development. Add $10/month if the dev project also requires paid tier. |

An all-free pilot with either option could have a nominal $20/month Vercel Pro plus free infrastructure, but neither provider’s Free database tier provides strong production availability/backup guarantees. The product stores financial records, so the recommendation prices production on a paid database tier and uses the free tier only for isolated development. Supabase Pro includes 7-day daily database backups; Neon Launch’s price is usage-based and plan restore/snapshot features vary. In both designs independent DB and document backups remain mandatory.

### Detailed trade-offs

| Criterion | Option A | Option B |
|---|---|---|
| Free-tier limits / suitability | Neon Free gives 1 GB DB, 100 CU-hours/project/month, 5 GB egress, 6-hour instant restore history limited to 1 GB of changes, and one manual snapshot. Compute can suspend after monthly quota. Good development tier; for real production, prefer Launch based on measured usage and recovery needs. R2 includes 10 GB-month standard storage and request allowances. | Supabase Free gives 500 MB DB, 1 GB Storage, 5 GB egress and 50k MAU. Projects can pause after low activity for a week. Free does not include daily downloadable backups. Good development tier; for production use Pro if required by availability/recovery expectations. |
| Vercel and connections | Neon pooled endpoint supports serverless. Current Neon guidance recommends standard `pg` TCP with Vercel Fluid and `attachDatabasePool` for warm-instance reuse; Neon pooled endpoint is also an option. Migrations and `pg_dump` use the direct endpoint. | Supabase recommends its transaction-mode shared pooler for serverless Postgres clients; use small connection limits and configure prepared statements per driver. Migrations/backups use direct/non-pooled access. |
| Auth security / complexity | Better Auth session cookies and DB-backed identities are portable, but YouX owns configuration, authorization checks, recovery, and MFA/passkey selection. Email verification/reset requires an email transport or an explicitly designed recovery method. Company authorization remains enforced in application and database policies where applicable. | Supabase Auth provides maintained session/auth workflows and JWT integration with RLS. Faster to implement; ensure server-side checks and strict policies. Service-role keys bypass RLS and must remain server-only. Auth migration requires mapping users, credentials, and sessions. |
| Private storage / access | R2 private bucket and short-lived presigned URLs; app must authorize before signing each one-key URL, keep credentials server-side, and keep object metadata/owner relation in Postgres. R2 is S3-compatible and independent from Neon. | Supabase private bucket; Storage policies can use the authenticated user/RLS. Database and Storage are integrated, but the Storage API/bucket metadata/policies are Supabase-specific. |
| Independent backups | `pg_dump` database plus R2 object listing/download, manifest and SHA-256; copy encrypted bundle to both local drives. R2 has no object-level backup that should replace this. Neon history/snapshots are not substitutes for an independent backup. | `pg_dump` plus separate Storage object download and manifest; Pro DB backups are daily/7 days but never include Storage objects. Independent exports are required regardless. |
| Portability / lock-in | Highest modularity of these options: standard Postgres + Drizzle; auth tables in Postgres; S3-compatible object API. Vercel, Neon, and R2 are independent providers. More moving parts and provider credentials. | PostgreSQL is portable; Supabase Auth/Storage APIs and RLS policies increase migration work. One provider simplifies integrations and account management. |
| Maintenance | More initial integration and security work, especially private-file authorization, auth recovery and email, and separate backup tooling. Each adapter can be replaced independently. | Lower initial effort and simpler integrated policies/console; more coordinated migration if leaving Supabase. |

### Recommendation
Prefer **Option A: Neon Launch (production) + Neon Free (development) + Better Auth + Cloudflare R2**, with Vercel Pro for the business production deployment. The indicative baseline is approximately **$36/month**, compared with approximately **$45/month** for Vercel Pro + Supabase Pro production + Supabase Free development. Neon Launch’s figure is usage-estimated rather than fixed. Option A better fits the stated portability goal and separates database, authentication, and object storage while keeping incremental service cost low at this scale. Its trade-off is additional application-owned auth and object-authorization work. If minimizing engineering/maintenance effort becomes more important than portability and about $9/month baseline difference, Option B remains reasonable.

Do not use Neon Free as the long-term production assumption simply to claim a $20 total. Its quotas and short recovery history are appropriate for development, not a dependable financial system. The exact Neon production bill must be checked with current usage and the plan calculator before provisioning. No account/service should be created until the user approves the architecture and monthly cost boundary.

### Modular provider boundaries
- **Database:** domain/repository interfaces use application-level entities and transactions. Drizzle schemas and SQL migrations target standard PostgreSQL; isolate provider connection setup in `db/`. Avoid Neon-specific SQL, branching APIs, or Supabase RPC as accounting dependencies.
- **Authentication:** app code depends on an `AuthService` interface that returns a verified principal and session claims. Better Auth adapter owns cookies, login, session rotation, recovery, and user persistence. Domain data refers to stable internal `user_id`; it does not embed provider-specific user claims in accounting records.
- **Document storage:** `DocumentStorage` interface exposes `put`, `read`, `deleteDraftObject`, `createShortLivedDownload`, `listForBackup`, and `verifyHash`. Persist provider-neutral bucket/key, original filename, MIME, size and SHA-256. Implement R2 adapter first; enforce authorization in an application service before every storage call. Use no public bucket/URL.
- **Configuration:** separate secrets by provider and environment. Local, Vercel Preview, and Vercel Production use separate Neon projects/branches, Better Auth secrets and R2 buckets/credentials. Cross-environment checks fail closed.
- **Email:** isolate optional email delivery behind a small adapter. Do not make a paid mail provider a hidden dependency; before enabling email-based account recovery, choose the delivery method and its cost/security properties.

### Updated Option A data flow and security
Browser → Vercel Next.js Node route/server action → Better Auth session verification and application authorization → Drizzle/Postgres repositories against Neon pooled connection → accounting posting function/transaction. For upload, server creates a short-lived upload capability scoped to a random single object key; browser uploads to private R2; server verifies metadata/hash and writes the document row. For download, server checks principal-to-company-to-transaction access and returns a short-lived presigned URL for exactly one object. R2 credentials and database credentials never enter browser code. Posted journal invariants and append-only audit history remain database-enforced.

For Neon with Vercel, use the current recommended Node.js/Fluid connection pattern and pooling strategy; verify library/runtime compatibility at implementation. Use pooled runtime connections and a direct connection for Drizzle migrations/backup. Do not create a new unbounded pool for each request. For Supabase, the equivalent design uses transaction-mode pooler for runtime and direct connection for migrations. Neither ORM adapter belongs in browser code.

### Migration and long-term maintenance
- All schema changes are reviewed SQL migrations committed to source. Run exactly once in an isolated development database, then preview/staging, then production after verified backup. Do not run migrations at Vercel function startup.
- Avoid provider-specific database features in financial rules. Use Postgres constraints/triggers/functions only where portable across standard PostgreSQL; document any exception.
- Keep database migration and document-storage migration independently runnable. A move from Neon to Supabase or another Postgres service is `pg_dump`/restore plus connection config and policy verification. A move from R2 to another S3-compatible provider copies objects and rewrites endpoint/credentials. Auth migration is easier when using Better Auth tables in the app database but still needs careful credential/session migration and security review.
- R2 object authorization remains application-owned. Integration tests must prove unauthorized users cannot obtain signed URLs and that signed URLs expire. Never trust a client-supplied object key without verifying ownership in Postgres.

### Backup strategy under Option A
- Database export uses direct Neon connection and `pg_dump --format=custom`; document export lists R2 keys, downloads every object, and creates a manifest with transaction link, key, original name, MIME, size, and SHA-256. Encrypt before writing to destinations.
- Backup completion is green only after PostgreSQL dump integrity and all document hashes verify. Copy to the encrypted external drive attached to the Mac and the physically separate encrypted drive; record which copies are current. Keep independent dated generations.
- For hosted production, clarify the scheduler: a Mac job requires Mac awake/network and fails to protect data if it silently misses runs; a CI/hosted scheduler needs narrowly scoped credentials and introduces a cloud execution location but not cloud backup storage. The two backup destinations remain the encrypted drives. Alert on stale or failed backups and rehearse restore into a fresh Neon project plus private R2 bucket.

### Remaining approval items
1. Approve Option A and its approximate ~$36/month baseline estimate (actual Neon compute/retention and Vercel overage may vary), or prefer Option B at approximately $45/month baseline for integrated auth/storage and less application-owned security work.
2. Confirm the production Neon plan/cost ceiling; recommendation is Launch rather than relying on Free production quota.
3. Choose Better Auth account recovery/MFA setup, including whether to add an email delivery provider or use another owner-controlled recovery method and associated costs.
4. Choose production and development R2/Neon environment layout and whether Vercel previews share development resources or receive their own isolated resources.
5. Confirm backup scheduler location, cadence, retention and stale-run alerting for the two encrypted drives.
6. Separately confirm the existing chart-of-accounts and tax/VAT mapping item before implementing the posting engine.

## Implementation notes — Phase 1 foundation (2026-12-29)
- Created the application in this previously empty Hesabi workspace; existing YouX repositories remain untouched.
- Local DB adapter uses PGlite, a PostgreSQL-compatible embedded runtime persisted under ignored `.local-data/postgres`. This is development-only and does not use SQLite. `APP_ENV=production` and any Vercel deployment reject `DATABASE_PROVIDER=local`; production target remains Neon PostgreSQL.
- Local files use a private filesystem adapter under ignored `.local-data/documents/<jalali-fiscal-year>/<jalali-month>/<random-uuid>`, with restrictive file permissions. The R2 adapter uses server-only S3 credentials and short-lived presigned PUT URLs; the upload confirmation reads the object and checks SHA-256 before marking it ready. Download requires an authenticated route and is `private, no-store`. Do not expose keys or public object URLs.
- Vercel environment requires `DATABASE_PROVIDER=neon` and `STORAGE_PROVIDER=r2`. R2 bucket CORS must permit only the deployed app origins and PUT with Content-Type; configure this when resources are provisioned. R2 account/access/secret/bucket settings are server-only.
- Local setup: `pnpm install`, `pnpm setup:local`, `pnpm dev`. Setup generates a local-only `.env.local`, applies ordered migrations to persistent PGlite, and idempotently seeds only YouX Studio, General/Peyda/Taktik, and user-facing categories. It does not create amounts, transactions, opening balances, or journal mappings. The user creates the initial local owner at `/setup-owner` with `BOOTSTRAP_TOKEN` from `.env.local`; public Better Auth sign-up requests are blocked and the setup route closes after the first account.
- Drizzle migration generation is `pnpm db:generate`; local application is `pnpm db:migrate:local`; the explicit non-production Neon path is `pnpm db:migrate:neon` and requires `DATABASE_PROVIDER=neon` plus `DATABASE_URL_UNPOOLED` without `-pooler`. Production migrations remain a controlled release task and are deliberately blocked from the local script.
- The schema has category `default_account_id` nullable and no account mappings. Draft insert + optional project allocation + audit event is one database transaction. Manual approval is enabled when required fields are complete; it changes workflow status and creates an audit event, not a journal entry. Journal posting and immutable posted-entry constraints remain later work.
- Current attachment limits: local upload maximum 15 MiB per file and 10 files per request; R2 direct upload maximum 100 MiB per file in the route validation. Allowed detected formats are PDF/JPEG/PNG/WebP. Original filename and bytes are preserved; duplicate SHA-256 files are warned about and still attached rather than silently discarded.
- Neon development project creation was rejected by the connected Neon tool because the only visible organization (`Vercel: hengameh's projects`) is Vercel-managed. Two unrelated projects were visible and left untouched. No Neon resource was provisioned. Local PGlite is the active workspace DB until a user-authorized Neon development project becomes available.

## Phase 1 verification recorded
- `pnpm setup:local`: migration and seed succeeded against PGlite; the seed contains no financial transactions or opening balances.
- `pnpm typecheck`: passed after initial implementation and before the current final build pass.
- `pnpm test`: passed 7 tests covering Rial/Toman integer conversion, Persian digits, Jalali conversion, invalid date rejection, and incomplete draft behavior.
- `pnpm lint`: passes; ESLint 9 reports a non-blocking warning because the Next 15 config is loaded through legacy eslintrc mode.
- Initial `pnpm build` passed before the document adapter was added. Re-run build after current changes before calling this phase complete.
- HTTP checks confirmed sign-in/setup pages render and public `/api/auth/sign-up/email` returns 404. Authenticated end-to-end setup and document upload have not been exercised against a real account/R2 bucket.
- Structured allocation UI now distinguishes unknown, company-wide, one-project, and shared percentage assignment. Draft shared rows are stored in basis points and may remain incomplete; the eventual approval/posting service must reject shared allocations unless they total exactly 10,000 basis points. The app checks all submitted projects belong to the company.
- Draft edit route is available only for `draft`/`needs_info` statuses and atomically updates the transaction, allocation rows, and audit record. No posted editing path exists.
- Owner setup now uses a singleton database claim row so concurrent authorized bootstrap requests cannot each create a first account.
- File validation is separated into a pure module and checks PDF/JPEG/PNG/WebP signatures before writing any file in a multi-file batch.
- Final Phase 1 checks after the latest form/allocation changes: `pnpm typecheck` passed; `pnpm lint` passed without warnings; `pnpm test` passed 9 tests; `pnpm build` passed after stopping the concurrent dev server (PGlite cannot be opened by two processes against the same persistent directory simultaneously).
- Local smoke test: first-owner setup and password sign-in returned 200; authenticated dashboard and manual transaction form returned 200; public signup returned 404; anonymous document retrieval returned 401. Temporary owner and bootstrap claim were removed, leaving no test transaction.
- Shared project allocation is represented in drafts. Manual approval requires exactly 100% allocation; posting remains a separate future workflow and must respect all accounting policies before writing journal records.
- Neon project provisioning remains blocked by the connected Neon tool: its only visible organization is Vercel-managed and rejects project creation. Use the isolated local PGlite environment in the meantime; do not point at unrelated existing projects.

## رابط بصری و داده آزمایشی
- زبان بصری پایه از مرجع 7news (فونت ایران‌یکان‌اکس، پس‌زمینه‌های خنثی، آبی تأکیدی، خطوط ظریف و گوشه‌های نرم) اقتباس شد. فایل‌های فونت فقط در همین برنامه و در `public/fonts` قرار دارند؛ مجوز وب‌فونت از یادداشت مجوزهای 7news تأیید نشده و پیش از انتشار عمومی باید بررسی شود.
- دستور `pnpm db:seed:samples` برای محیط محلی سه پیش‌نویس آزمایشی مشخص‌شده می‌سازد. منبع آن‌ها `sample` است؛ هیچ‌کدام ثبت یا به دفتر حسابداری ارسال نمی‌شود. اجرای مجدد باید بدون تکثیر داده تمام شود.
- تنظیمات MVP امکان افزودن پروژه و دسته‌بندی هزینه/درآمد و فعال یا غیرفعال‌کردن آن‌ها را می‌دهد. ردیف‌های غیرفعال و ارجاع تراکنش‌های پیشین حفظ می‌شوند؛ برای تغییرات رویداد حسابرسی ثبت می‌شود. نگاشت حساب دفترکل به دسته در این مرحله خالی می‌ماند.
- برای دموی محلی، `pnpm db:seed:samples` سه پیش‌نویس با منبع `sample` ایجاد می‌کند (سرور، اجاره و درآمد نامشخص). اجرای مجدد تکراری نیست و هیچ ثبت حسابداری یا مانده‌ای تولید نمی‌کند.
- در صفحه انتخاب نوع تراکنش، گزینه‌های پرتکرار هزینه/درآمد در دسترس فوری‌اند و موارد دیگر جمع شده‌اند. فرم تفاوت شناسایی هزینه/درآمد و تسویه‌ی پرداخت/دریافت را توضیح می‌دهد. تنظیمات وضعیت را با برچسب «فعال/غیرفعال» و راهنمای کوتاه نشان می‌دهد؛ همه‌ی selectها نشانگر بازشدن استاندارد دارند.
- برای محافظت از PGlite محلی، زمان `next build` هر worker از دیتابیس موقت حافظه‌ای استفاده می‌کند؛ فقط اجرای توسعه به مسیر پایدار `.local-data/postgres` وصل می‌شود.

## تصمیم اجرایی دمو و مسیر سادهٔ ثبت (2026-12-29)

- این نسخه، دمو/محیط نیازسنجی محلی است؛ مسیر محصول واقعی بعدی همچنان Next.js روی Vercel با Neon PostgreSQL و ذخیره‌سازی خصوصی R2 است. داده‌ساز نمونه هم‌زمان `APP_ENV=development`، دیتابیس PGlite محلی و ذخیره‌سازی فایل محلی را الزام می‌کند؛ endpoint آن در preview/production پاسخ 403 می‌دهد. هیچ seed مالی به migration یا استقرار واقعی اضافه نمی‌شود.
- پس از ورود، تنظیمات شرکت دکمهٔ «آماده‌کردن مجموعه نمونه» دارد. داده‌ساز idempotent است و پیش‌نویس‌های هزینه، درآمد، طلب، بدهی، وام شریک، پرداخت/دریافت بدون پیوند، انتقال، بازپرداخت و هزینه با تخصیص ۶۰/۴۰ را می‌سازد؛ دو PDF صریحاً ساختگی را هم خصوصی به تراکنش سرور وصل می‌کند. همه با `source=sample` و وضعیت draft هستند؛ مانده یا دفترکل واقعی ایجاد نمی‌کنند.
- مسیر روزمره کوتاه است: دو انتخاب اصلی «هزینه شرکت» و «درآمد شرکت»، سپس مبلغ/واحد، تاریخ شمسی، شرح، دسته و در صورت لزوم پرداخت/پروژه. انواع دیگر پشت گزینهٔ «موارد دیگر» هستند. کاربر می‌تواند «ذخیره پیش‌نویس» را بزند یا اگر داده‌های لازم کامل‌اند «ثبت و تأیید» را همان‌جا انتخاب کند. این تأیید فقط وضعیت و audit event را ثبت می‌کند و journal نمی‌سازد؛ موارد مبهم مانند funding بدون طبقه‌بندی، پرداخت/دریافت بدون پیوند و refund بدون تراکنش مرجع مسدود می‌مانند. هیچ ثبت خودکاری وجود ندارد.
- در جزئیات پیش‌نویس نیز اقدام تأیید با دلیل دقیق مسدودشدن نمایش داده می‌شود و تراکنش تأییدشده را می‌توان با رویداد حسابرسی به پیش‌نویس برگرداند؛ هنوز هیچ عملیات posting دفترکل وجود ندارد.
- دسته‌های پایه با نام قابل ویرایش حفظ شناسه و سوابق قبلی را می‌دهند؛ دسته‌های افزوده‌شده سفارشی‌اند. رنگ نوع درآمد و هزینه متفاوت است. وضعیت با برچسب کوتاه «فعال/غیرفعال» نشان داده می‌شود و توضیح زیر فهرست معنای آن را می‌گوید. پروژه و دسته حذف دائمی نمی‌شوند.
- بنچمارک UX: [Actual Budget](https://actualbudget.org/docs/transactions/importing/) ثبت مستقیم از نمای حساب را با ورودی کم و ثبت قابل ویرایش نشان می‌دهد؛ [Akaunting](https://akaunting.com/hc/docs/project-management/adding-transaction/) ثبت سرراست درآمد/هزینه همراه پروژه را الگو می‌دهد؛ [Firefly III](https://github.com/firefly-iii/docs/blob/main/docs/docs/how-to/firefly-iii/finances/transactions.md) تفاوت دریافت/پرداخت/انتقال و پیوند بازپرداخت‌ها را روشن می‌کند، اما انتخاب‌های حسابداری‌اش برای فرم اصلی حسابی زیادی پیچیده است. بنابراین دو عمل رایج در دسترس فوری‌اند و انواع تخصصی عقب‌تر قرار گرفته‌اند.
- بررسی UX دمو: صفحهٔ گزارش اکنون فقط رکوردهای `source=sample` را برای هزینه، درآمد، دسته، پروژه و ماه شمسی جمع می‌زند؛ همهٔ عددها صریحاً به‌عنوان گزارش نمایشیِ پیش‌نویس برچسب می‌خورند. اقدام ساخت نمونه از داشبورد، گزارش‌ها و تنظیمات در دسترس است. این مسیر فقط در development + PGlite + local storage فعال است.
- تنظیمات نمایش نام شرکت و نام پروژه‌ها را قابل ویرایش کرده است؛ نام دسته‌ها نیز مثل قبل قابل ویرایش، فعال‌سازی و غیرفعال‌سازی هستند. ویرایش نام شرکت/پروژه audit event دارد و نام شرکت در پوسته و داشبورد منعکس می‌شود. راهنماهای پراکندهٔ اصلی به InfoTip کلیکی تبدیل شدند.
- پس از خطای WAL در PGlite، پایگاه خراب در `.local-data/recovery/` حفظ و توسعه با schema و migration تازه بازسازی شد. حساب تست محلی و ۱۲ پیش‌نویس نمونه به‌همراه دو PDF خصوصی ساخته شدند؛ هیچ رکوردی در production ارسال نشده است.
- بررسی نهایی UX دمو: `pnpm typecheck`, `pnpm lint`, `pnpm test` (۱۴ تست) و `pnpm build:isolated` موفق شدند. smoke test با نشست محلی: ۱۲ ردیف تراکنش، گزارش و فهرست HTTP 200، نمونهٔ سرور و هر دو PDF در جزئیات تراکنش دیده شدند.
- برای جلوگیری از هم‌زمان نوشتن dev server و build در `.next`, `NEXT_DIST_DIR` قابل تنظیم است و `pnpm build:isolated` از `.next-demo-build/` استفاده می‌کند.
## Implementation update — settlement capture (2026-12-29)

- Transaction detail now reads existing `settlements` rows and exposes a Persian RTL settlement form for expense, income, payable, receivable, and explicitly classified funding transactions.
- Settlement date is converted from Jalali input to the stored ISO date. Amount is normalized to integer Rials. Multiple settlement rows can be appended, but the sum cannot exceed the transaction amount.
- Settlement write, payment-status derivation, and audit event share one database transaction. The parent transaction row is locked while checking the current total to prevent concurrent overpayment. The account reference stays null because the cash/bank account chart and opening balances are not configured. No journal entry is generated.
- The payer/receiver name currently lives in the settlement notes as a labeled line. It is not yet a contact foreign key and cannot be used to calculate founder balances.
- Approval validation compares paid/partial state with settlement rows. Standalone payment, receipt, transfer, and refund kinds still remain drafts until linking/classification exists.
- Added settlement and approval unit coverage. `pnpm typecheck`, `pnpm lint`, `pnpm test` (18 tests), and `pnpm build:isolated` all pass. The isolated build avoids writing into the active development server's `.next` directory.
- Transaction list queries accept category, allocated project, payment-status and ready-document filters in addition to existing text/kind/workflow filters. Project filter is based on explicit allocation rows only. Date-range filtering remains future work.
- Amount controls group Persian digits during entry. A new transaction defaults to IRR. The preview is unit-aware: IRR input shows the Toman quotient in words plus any sub-Toman Rial remainder; IRT input shows the exact multiplied Rial value in words. Unit labels are provided by the preview caption, so the number text does not redundantly repeat the unit.

- Standalone payment/receipt drafts can be linked to an expense/payable or income/receivable respectively. The action locks source/target rows, rejects direction mismatch, closed targets and over-settlement, then inserts an immutable source-linked settlement, updates payment status, approves the reviewed payment/receipt draft, and writes audit events. A unique nullable settlement source key blocks duplicate linking. This behavior requires the generated additive `drizzle/0003_large_supreme_intelligence.sql` migration.
- That migration has not been applied locally because the existing PGlite directory currently fails startup with an invalid checkpoint. No data reset was attempted. A post-failure copy is preserved under `.local-data/recovery/postgres-pre-work-20261229-191600`; database-backed verification and launching the latest app are blocked pending a recovery decision.
# Current implementation clarification — local environments

This section supersedes earlier setup passages that describe Supabase, `.env.local`, or the former `.local-data/postgres` path. The approved future production direction remains Neon + private R2, but no production services have been provisioned.

- **Development:** `APP_ENV=development`, local PGlite at `.local-data/development/postgres`, private files at `.local-data/development/documents`, env in `.env.development.local`, port 3000, and build output `.next-development`.
- **Demo:** `APP_ENV=demo`, PGlite at `.local-data/demo/postgres`, private files at `.local-data/demo/documents`, env in `.env.demo.local`, port 3001, and build output `.next-demo`.
- Both local environments require exact paths and an environment marker before database/storage access. App startup does not create, reset, or migrate a database. `db:seed:demo` requires the explicit demo environment/provider/path and resets only the demo root.
- `pnpm setup:local` creates environment files without overwriting existing ones and initializes development only when its dedicated path does not exist. Development initialization applies all checked-in migrations and inserts only company, projects, and categories. It does not create a login user, contacts, financial activity, accounts, or opening balances.
- Build uses `APP_ENV=build` and an isolated disposable PGlite context. `pnpm build` does not seed or apply migrations. The future hosted runtime must explicitly select Neon and R2; no local filesystem database/storage is accepted on Vercel.
- Existing corrupt PGlite files and recovery copies are retained unchanged under the old paths and `.local-data/recovery/`. The current development database is a separate newly initialized database.
- For owner setup, read `BOOTSTRAP_TOKEN` only from the matching ignored local env file. The development and demo tokens are independent. The owner chooses the account password at `/setup-owner`.

The dated operational commands and current capability status are documented in [README.md](./README.md) and [IMPLEMENTATION_GAPS.md](./IMPLEMENTATION_GAPS.md). Historical sections below remain as design history where they describe an earlier architecture and must not be interpreted as current runtime configuration.

