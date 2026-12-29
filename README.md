# حسابی — مدیریت مالی YouX Studio

رابط فارسی و راست‌چین برای مدیریت مالی YouX Studio. ثبت تراکنش از فرم ساختاریافته انجام می‌شود؛ ذخیرهٔ پیش‌نویس با تأیید و ثبت حسابداری یکی نیست.

## محیط‌ها

- توسعه: `http://127.0.0.1:3000`، پایگاه دادهٔ پایدار PGlite در `.local-data/development/postgres` و اسناد خصوصی در `.local-data/development/documents`.
- دمو: `http://127.0.0.1:3001`، پایگاه داده و اسناد جدا در `.local-data/demo/`. نشان محیط در برنامه مشخص می‌کند دمو باز است.
- تولید: هنوز راه‌اندازی نشده؛ هیچ فرمان توسعه‌ای به Neon یا R2 وصل نمی‌شود.

راه‌اندازی نخست توسعه (فقط وقتی محیط توسعه هنوز ساخته نشده):

```bash
pnpm install
pnpm setup:local
pnpm dev
```

`setup:local` فایل‌های محیطی را فقط در صورت نبودن ایجاد می‌کند و پایگاه دادهٔ توسعهٔ موجود را بازنشانی نمی‌کند. برای ساخت حساب مالک، در `/setup-owner` توکن `BOOTSTRAP_TOKEN` را از `.env.development.local` وارد کن؛ ایمیل پیشنهادی `owner@youx.test` است و رمز عبور را خودت تعیین می‌کنی. توکن دمو در `.env.demo.local` جداست و فقط با `/setup-owner` روی پورت ۳۰۰۱ کار می‌کند.

## اجرای روزمره

```bash
pnpm dev                 # توسعهٔ پایدار، پورت 3000
pnpm dev:demo            # محیط دمو، پورت 3001
pnpm db:seed:demo        # بازسازی فقط داده‌ها و اسناد دمو
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e            # نیازمند روشن بودن هر دو سرور محلی
pnpm build               # build تولید؛ بدون seed یا migration
pnpm build:isolated      # build جدا برای اجرا هم‌زمان با سرور توسعه
```

دادهٔ قدیمی PGlite و نسخه‌های بازیابی دست‌نخورده در مسیرهای recovery باقی مانده‌اند. پایگاه توسعهٔ تازه عمداً هیچ تراکنش، مخاطب، حساب یا ماندهٔ افتتاحیه ندارد. مهاجرت‌ها به‌ترتیب اعمال شده‌اند. اجرای معمول برنامه هیچ پایگاه داده‌ای را مقداردهی یا بازنشانی نمی‌کند.

## مهاجرت و نگهداری

- `pnpm db:generate` برای تولید SQL مهاجرت Drizzle.
- `pnpm db:migrate:local` برای اعمال مهاجرت روی توسعهٔ محلی.
- `pnpm db:migrate:demo` برای اعمال مهاجرت روی دمو.
- `pnpm db:migrate:neon` برای اتصال Neon پیکربندی‌شده؛ فعلاً برای استفادهٔ روزمره لازم نیست.

تمام فایل‌های `.env.*.local` و `.local-data/` از Git مستثنا هستند. توکن‌ها و کلیدها را به اشتراک نگذار. محیط‌های توسعه و دمو credential، پایگاه داده و ذخیره‌سازی مجزا دارند. دمو فقط از `pnpm db:seed:demo` بازسازی می‌شود و این دستور پیش از هر تغییری محیط و مسیرهای دقیق را بررسی می‌کند.

جزئیات محصول، طراحی فنی و وضعیت قابلیت‌ها در [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md)، [TECHNICAL_DESIGN.md](./TECHNICAL_DESIGN.md) و [IMPLEMENTATION_GAPS.md](./IMPLEMENTATION_GAPS.md) ثبت می‌شوند.

پژوهش حسابداری، مالیات و دامنه در پوشهٔ [docs/accounting-domain](./docs/accounting-domain/) نگهداری می‌شود. وضعیت دسترسی و تحلیل محصول Liyam در [liyam-feature-analysis.md](./docs/accounting-domain/liyam-feature-analysis.md) آمده است؛ صفحات دمو در این نشست قابل‌دسترسی نبودند.
