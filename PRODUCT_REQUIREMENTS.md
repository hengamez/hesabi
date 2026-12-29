# YouX Studio Finance — Product Requirements

## Current local environment behavior
Development and demo are separate local environments with independent PGlite and private document directories. Development is persistent and has no fabricated financial activity; demo data is isolated and identified by an environment badge. The detailed operational paths and commands are in the current environment clarification at the top of `TECHNICAL_DESIGN.md` and in `README.md`.

## Purpose
A Persian-first, RTL financial workspace for the founder of YouX Studio. It turns a message and optional supporting files into a reviewable transaction draft. The founder decides whether to post it. The product explains business meaning in plain Persian and keeps accounting mechanics in the backend.

## Product principles
- Persian (fa-IR) and RTL are the default from the first screen. Use shadcn/ui components, Radix primitives, Tailwind CSS, logical CSS properties, and an RTL-aware icon/layout approach. English can be added later without changing the data model.
- Every uncertain field remains unknown and is surfaced for confirmation. Rules-based extraction is optional assistance; structured manual entry always works.
- Transaction, obligation, and settlement are separate concepts. An expense can be unpaid or paid personally; payment alone does not create a second expense.
- Integer Rials are canonical. Inputs/outputs may use Tomans only with visible unit labels and the explicit 10 Rial = 1 Toman conversion.
- Posted accounting history is append-only. Corrections use reversals and replacements with links and audit records.
- This is an internal finance tool, not a tax-compliance product. No Iranian tax/legal compliance claim.

## MVP outcomes
1. Founder signs in and sees an empty, useful dashboard.
2. Founder enters a transaction manually in Persian, optionally attaches multiple files, reviews a summary, and explicitly approves it.
3. Founder can find transactions by date, project, category, status, payment status, and document presence.
4. Company-wide, project-specific, and shared percentage allocation are supported. Unclear allocation remains unassigned.
5. A personal payment for a company expense records the expense and the company’s payable to the founder separately.
6. Documents remain private; duplicate hashes warn without silently discarding files.
7. Financial summaries derive only from posted records; drafts/pending approvals are labeled separately.

## Scope
### Phase 1 — foundation
- Local development setup, migrations, auth, company profile, projects (YouX General, Peyda, Taktik), default categories/account mappings, manual draft form, transaction list, private document upload, dashboard empty states and real posted totals.
- Persian RTL shell and shadcn/ui design system.
### Phase 2 — inbox and approvals
- Conversation-style message input; deterministic Persian/Latin number and date parsing where unambiguous; extraction rules; draft summary; missing-field questions; approve/edit flow; founder/partner settlement tracking.
### Phase 3 — accounting and portability
- Double-entry posting engine, period/report views, CSV validation/import/export, scheduled logical backups, restore runbook and reconciliation checks.
### Phase 4 — optional local assistance
- Adapter boundary for an offline local model; disabled by default; no document or financial data leaves the selected local runtime. No paid or cloud AI API.

## Transaction workflow
1. Receive text and zero or more files.
2. Create an unposted draft. Preserve source message and file metadata/hash.
3. Extract only explicitly supported values. Unknown values remain null; extraction provenance and confidence are stored.
4. Ask targeted questions for required missing/ambiguous fields; do not post automatically.
5. Suggest category/project using transparent rules; allow General, a project, shared percentages, or unallocated.
6. Show a plain-language summary: kind, date, amount and unit, counterparty, category, allocation, paid/unpaid state, payer/source account, documents, and unresolved items.
7. Founder edits or confirms. Approval records who/when and the exact draft version.
8. Posting creates balanced journal lines in one database transaction and links files.
9. Corrections create reversal/replacement entries and immutable audit events.

## User-facing transaction concepts
- Expense / income: business activity recognized under an explicit policy/date.
- Payment / receipt: cash movement/settlement; can settle an existing payable/receivable.
- Transfer: movement between company cash accounts; no income/expense.
- Founder/partner funding: company receives funds and records amount owed/equity according to an explicit chosen policy.
- Refund: linked reversal/credit event; retain original transaction.
- Accounts payable/receivable: unpaid obligation/claim, with counterparty and due date if known.

## Initial categories
Hosting and infrastructure; Domains and subscriptions; Software and tools; Product development; Design and content; Office rent; Marketing; Professional services; Bank fees; Taxes and legal expenses; Other expenses. Category labels are separate from mapped ledger accounts.

## Dashboard and transaction list
Dashboard cards: expenses, income, cash/bank balances by account, amount owed to founders/partners, unpaid supplier invoices, pending approvals, monthly summary, and project expense breakdown (YouX General, Peyda, Taktik). Display clear no-data states and data-period context. Do not show seeded/sample money values.

Transaction rows show Persian date, description, counterparty, amount/unit, category, project/allocation, human status, settlement status, and attachment indicator. Search text plus filters: date range, project, category, status/payment status, documents.

## Documents
Private objects only. Preserve original bytes and filename; record MIME type, size, SHA-256, upload time/user, storage key, optional document date/type, and transaction link. Warn on matching hash and offer link-existing/keep-separate after review. View/download through authenticated server authorization and short-lived signed URLs where needed. Never place service secrets or public object URLs in browser code.

## CSV
UTF-8 (BOM accepted on import), comma-delimited, RFC 4180 quoting. Header version `youx-finance-transactions-v1`. Columns: `transaction_id,kind,status,date_jalali,amount,amount_unit,currency,description,category,project,allocation_json,counterparty,payment_status,payment_account,document_names,notes`. Currency is `IRR`; `amount_unit` is mandatory `IRR` or `IRT`; export includes exact original entered value where available and canonical Rial value in a separate documented field in v1. Dates use `YYYY-MM-DD` Jalali. Import first validates and previews all rows, reports row errors and duplicate candidates, then requires explicit commit. CSV exports omit secrets and document contents; document names only.

## Non-goals
ERP breadth, payroll, inventory, tax filing, bank integrations, multi-company SaaS, autonomous posting, cloud AI/document OCR, mandatory Telegram, and public document links.

## Acceptance criteria
- Any draft with missing amount/date/kind or other policy-required fields cannot post.
- No uncertain extracted value is silently accepted.
- Every posted journal balances in integer Rials.
- A founder-paid business expense produces one expense and one payable to the founder, not duplicate expense recognition.
- Shared allocation percentages total exactly 100.00% (basis points); rounding remainder is deterministic and auditable.
- Duplicate hashes produce a warning and preserve the source file unless an authorized explicit resolution is chosen.
- Dashboard amounts exclude drafts and reversed originals are presented with their reversals.

## Entry methods (clarified)
The product is **form-first, not chat-first**. The structured form is the default and must be fully usable when quick entry is disabled or unavailable. Quick entry is a separate optional secondary feature. Both create the same transaction draft shape and use the same validation, document attachment, approval, posting, audit, and correction workflows.

### Structured form (primary)
Start with a short “نوع تراکنش” selection and reveal only relevant fields. Use familiar Persian labels, examples, and help text; never expose debit/credit terminology.

Common fields:
- Type (expense, income, payment/receipt, transfer, founder/partner funding, refund, payable/receivable)
- Date (required to post; Persian calendar picker; defaults to today but user can change; default is visible)
- Amount (required to post; explicit تومان/ریال selector; canonical Rials)
- Short description (required to post)
- Counterparty (optional until required by the selected type/policy; searchable contact picker plus add contact)
- Category (required for expense/income; shown in plain Persian)
- Allocation (YouX General / Peyda / Taktik / shared percentages / not yet known; no forced project)
- Documents (zero or multiple uploads; optional unless the user’s policy marks evidence required)
- Notes (optional)

Conditional fields:
- Expense or income: category, business date, allocation, counterparty; payment state asks “پرداخت شده؟” with paid/partly paid/not yet paid/unknown. If paid, reveal payment date, paid amount when partial, and “پرداخت از کدام حساب/توسط چه کسی؟”. Choosing founder/partner reveals payer contact and records the company payable separately.
- Payment or receipt: direction, date, amount, source/destination cash account as applicable, counterparty, and link to an existing payable/receivable/transaction when applicable. If no linked obligation is selected, explain that the user is recording a standalone cash movement and request classification before posting if unclear.
- Transfer: source account and destination account are required and must differ; no category field. Project allocation is normally absent unless an explicit policy supports it.
- Founder/partner funding: received/paid direction, founder/partner contact, company cash account, date, amount, and explicit classification “company loan/amount owed” or “capital contribution”; do not infer classification.
- Refund: original transaction link when known, amount/date, refund direction/account, and reason; if original is unknown, allow draft but request clarification before posting.
- Accounts payable/receivable: obligation direction, counterparty, recognition date, due date optional, amount, category for business activity, and settlement status. A later settlement links to this record.
- Shared allocation: repeat project + percentage rows, require total exactly 100% before approval; show computed Rial amounts and rounding behavior.

Draft summary is generated from entered fields and labels unknown values plainly. Save draft is always available when incomplete; approval/posting is blocked only for required unresolved fields and shows a short actionable list.

### Quick entry (secondary)
An optional separate “ورود سریع با متن” path accepts a natural Persian message and attachments. Deterministic rules may suggest values; no AI model is required. The user can edit each field, answer missing-information prompts, and approve. Disabling/removing quick entry must not affect structured entry or existing records.

## Confirmed accounting and data-control decisions
- Recognition date is the actual business date: invoice date or date product/service was received for expenses; date income was earned/service delivered for income. Payment/receipt settlement dates are separate fields and never silently replace recognition date.
- Prepaid and multi-period expenses are flagged for explicit classification. Do not automatically expense immediately or amortize.
- Every founder/partner funding event requires an explicit loan or capital contribution classification; never infer it.
- Opening balances and effective dates must be entered and verified before dashboard cash/bank balances are shown. Until then, display “تنظیم نشده” (“Not configured”), never a zero balance.
- Unlinked payments and refunds remain drafts until explicitly classified or linked. Do not treat them as new expenses/income without determining accounting meaning.
- Financial database and original documents are local by default. No hosted database/storage or external AI service is required. Backups are automated where possible to two independent encrypted local drives: one attached to the Mac and one stored separately. Verify backups and document restore steps.

## Deployment and data location (revised)
YouX Finance is intended to launch as a browser-accessible web application hosted on Vercel, with production data in Supabase PostgreSQL and original financial documents in Supabase private Storage. Local development on macOS remains preferred, but it connects only to an isolated development Supabase project/storage environment. Production and development data, credentials, and storage buckets must never be shared. There is no SQLite production database. Keep Drizzle/PostgreSQL and storage/auth boundaries modular to reduce provider lock-in. No hosted AI service is required or permitted for financial document processing.

## Implementation status — Phase 1 foundation (2026-12-29)
- Added a Next.js/TypeScript app shell with Persian RTL defaults, Vazirmatn font, shadcn-style component primitives, desktop navigation and mobile navigation.
- Added Better Auth email/password sign-in and a token-gated, first-account-only setup route. Public sign-up is blocked. Local bootstrap token and auth secret are kept in ignored `.env.local` with restrictive file permissions.
- Added Drizzle PostgreSQL schema and versioned migrations for company, projects, user-facing categories, account placeholders, transactions, allocations, settlements, opening balances, audit events, and documents.
- Added local persistent PGlite development mode (PostgreSQL-compatible, not SQLite) and a Neon connection adapter for isolated non-production cloud configuration. No production credentials are present.
- Added company/project/category setup with no financial transactions, opening balances, or journal/account mappings seeded.
- Added structured Persian manual draft form, Persian date conversion, explicit Rial/Toman conversion, draft detail view, transaction list with search/type/status filters, settings, and honest empty/unconfigured dashboard states. No transaction posts automatically.
- Added a private local document adapter and R2 S3-compatible adapter boundary, authenticated local file upload, direct R2 presigned upload flow, authenticated private download route, SHA-256 duplicate warnings, and audit metadata.
- Development caveat: Neon project creation was attempted through the connected Neon integration and rejected because the only available Neon organization is Vercel-managed. No existing unrelated project was changed. The app therefore runs locally against persistent PGlite until an isolated Neon development project can be provisioned through an allowed path. Vercel runtime is configured to fail closed unless Neon and R2 are selected.
- Added explicit allocation choices in the structured draft form: not yet known, company-wide, one project, or shared percentage allocation. Shared allocations retain entered project percentages in basis points; the approval gate will require a total of exactly 100.00% before posting.
- Added editable draft route with before/after audit events. Posted transactions remain outside the editable route.
- Added private local file upload for the local environment and a server-authorized R2 direct-upload adapter path. Document upload checks file signatures, enforces size/count limits, stores SHA-256, warns on matching hashes, and exposes downloads only via authenticated non-cacheable routes.
- Added database-enforced singleton claim to prevent simultaneous initial-owner setup requests from racing.
- Follow-up verification: local setup/sign-in smoke test passed, protected dashboard and transaction form returned HTTP 200, public signup returned 404, and unauthenticated document download returned 401. Temporary owner and bootstrap claim were removed after the check.
- Current check results: `pnpm typecheck`, `pnpm lint`, `pnpm test` (9 tests), and `pnpm build` pass. No Vercel deployment, Neon paid plan, production credentials, or R2 bucket was created.

## داده و نمایش آزمایشی
- برای آشنایی با گردش کار، پیش‌نویس‌های آزمایشی باید در رابط با برچسب «نمونه آزمایشی» از داده واقعی قابل تمایز باشند.
- داده آزمایشی صرفاً در پایگاه داده محلی توسعه ایجاد می‌شود، وضعیت پیش‌نویس دارد و نباید به‌عنوان درآمد، هزینه ثبت‌شده یا مانده نمایش داده شود.
- جهت‌گیری بصری Persian RTL و فونت IRANYekanXFaNum مطابق مرجع 7news است؛ مجوز آن برای انتشار عمومی نیازمند تأیید مستقل است.
- پروژه‌ها/مراکز هزینه و دسته‌بندی‌های هزینه/درآمد باید از صفحه تنظیمات قابل افزودن و فعال/غیرفعال‌کردن باشند. حذف دائمی از رابط کاربری وجود ندارد تا ارجاع سوابق حفظ شود.
- فهرست تراکنش‌ها باید اقدام‌های «جزئیات» و «ویرایش» را برای پیش‌نویس‌ها به‌صورت آشکار نشان دهد.
- انتخاب نوع تراکنش باید با واژه‌های روزمره، آیکون و توضیح اثر آن نمایش داده شود؛ تفاوت هزینه/درآمد با پرداخت/دریافت صریح باشد.
- وضعیت فعال دسته یا پروژه باید کاربردش را توضیح دهد: در ثبت جدید قابل انتخاب است یا فقط در سابقه نگهداری می‌شود.
- در نسخه دمو، seed کامل داده‌های ساختگی باید فقط روی توسعه محلی و به شکل idempotent انجام شود؛ شامل پیش‌نویس برای انواع و حالت‌های پشتیبانی‌شده و سند PDF ساختگی خصوصی. هیچ‌کدام نباید به حساب یا مانده واقعی اضافه شوند و هیچ seed مالی وارد تولید نشود.
- آماده‌سازی مجموعه نمونه باید از داشبورد و گزارش‌ها در دسترس باشد. گزارش دمو باید هزینه، درآمد، دسته، پروژه و ماه شمسی را از نمونه‌ها نشان دهد و آشکارا اعلام کند ارقام پیش‌نویس و نمایشی‌اند، نه مانده یا گزارش واقعی.
- ثبت روزمره باید با دو انتخاب واضح هزینه/درآمد و فرم کوتاه آغاز شود. انواع کم‌کاربردتر زیر گزینهٔ جدا قرار می‌گیرند. پیش‌نویس را می‌توان مستقیم تأیید کرد وقتی الزاماتش کامل‌اند؛ تأیید دستی به تنهایی journal posting نیست.
- برای دسته‌ها، نام قابل ویرایش، افزودن دستهٔ سفارشی، رنگ متمایز درآمد و هزینه و وضعیت کوتاه «فعال/غیرفعال» لازم است. برچسب «پیش‌فرض» کنار دسته‌ها نمایش داده نمی‌شود و غیرفعال‌سازی سوابق را حفظ می‌کند.
- راهنماهای توضیحی نباید فضای ثابت صفحه را اشغال کنند؛ در صورت نیاز با آیکون اطلاعات/علامت سؤال باز شوند.
- نام نمایشی شرکت و نام پروژه‌ها باید از تنظیمات قابل تغییر باشند؛ تغییرات با audit event ثبت و در عنوان‌های برنامه منعکس شوند.
## Implementation update — settlement capture (2026-12-29)

- A transaction can contain multiple dated payments or receipts. Each row records amount (entered in Rial or Toman, stored in integer Rials), payer/receiver text, and optional note independently of the recognition date.
- The details page shows recorded settlement rows and remaining amount. Paid/partial status is checked against saved settlement rows before approval. Overpayment is blocked.
- Settlement records are append-only in the current UI. Account selection, bank/cash balances, accounting posting, and founder reimbursement classification are not implemented yet; a payer name alone does not create a company debt to a founder.
- This behavior is available only for expense, income, payable, receivable, and funding entries with the required explicit funding classification. Unlinked payment/receipt/refund/transfer drafts remain unapproved.
- Transaction list filters now include category, explicit project allocation, payment state, and whether a ready document is attached. Date-range filters are not yet implemented.
- The default filter bar prioritizes search, transaction type, and registration status. Less-used category/project/payment/document filters are progressively disclosed and remain open when an advanced filter is active. Rial/Toman amount inputs show Persian thousands separators during entry; stored and submitted values remain integer Rials.
- New transaction amounts default to Rial. With Rial selected, the form shows the Toman equivalent in Persian words without repeating the unit; any remainder below one Toman is stated in Rials. With Toman selected, it shows the multiplied Rial equivalent in words. Existing drafts preserve their recorded input unit when edited.

- Standalone payment drafts can be linked once to an expense or payable; receipt drafts can be linked once to income or receivable. Linking creates a dated settlement and reduces the target's remaining amount without creating a second expense/income. Wrong-direction links, closed targets, duplicate links, and overpayment are rejected. The local database migration for this behavior is pending because the existing PGlite data directory currently fails checkpoint recovery; do not treat the workflow as locally verified until that is resolved.
