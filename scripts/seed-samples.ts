import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { and, eq } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";
import path from "node:path";
import { env } from "../src/lib/env";
import { assertInitializedLocalEnvironment } from "../src/lib/local-environment";
if (env.APP_ENV !== "demo" || env.DATABASE_PROVIDER !== "local" || !env.PGLITE_DATA_DIR || !env.LOCAL_DOCUMENTS_DIR) throw new Error("Sample transactions may only be seeded into the explicit demo environment.");
const dir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
assertInitializedLocalEnvironment("demo", dir, path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR));
const client = new PGlite(dir);
try {
  await client.waitReady;
  const db = drizzle(client, { schema });
  const [company] = await db.select().from(schema.companies).limit(1);
  const [owner] = await db.select().from(schema.user).limit(1);
  if (!company) throw new Error("ابتدا pnpm setup:local را اجرا کنید.");
  const refresh = process.argv.includes("--refresh");
  const categoryRows = await db.select().from(schema.categories).where(eq(schema.categories.companyId, company.id));
  const projectRows = await db.select().from(schema.projects).where(eq(schema.projects.companyId, company.id));
  const category = (name: string) => categoryRows.find((item) => item.nameFa === name)?.id ?? null;
  const project = (code: string) => projectRows.find((item) => item.code === code)?.id ?? null;
  const rows = [
    { kind: "expense", recognitionDate: "2026-05-31", amountIrr: 30_000_000n, enteredAmount: "3", enteredUnit: "TOM", description: "نمونه آزمایشی · هزینه سرور پیدا؛ پرداخت شخصی", categoryId: category("میزبانی و زیرساخت"), counterpartyName: "ارائه‌دهنده سرور (نمونه)", paymentStatus: "paid", fundingClassification: null, allocationKind: "single", projectCode: "PEYDA", notes: "نمونه آموزشی: خدمت در ۱۴۰۵/۰۳/۱۰ دریافت و مدیر شخصاً پرداخت کرده است. نوع بازپرداخت یا بدهی به مدیر را برای ادامه‌ی جریان کار بررسی کنید." },
    { kind: "expense", recognitionDate: "2026-05-22", amountIrr: 60_000_000n, enteredAmount: "6", enteredUnit: "TOM", description: "نمونه آزمایشی · اجاره دفتر خرداد ۱۴۰۵", categoryId: category("اجاره دفتر"), counterpartyName: "مالک دفتر (نمونه)", paymentStatus: "unpaid", fundingClassification: null, allocationKind: "company", projectCode: "GENERAL", notes: "نمونه آموزشی: صورتحساب اجاره‌ی این ماه هنوز پرداخت نشده است." },
    { kind: "income", recognitionDate: "2026-06-05", amountIrr: null, enteredAmount: null, enteredUnit: null, description: "نمونه آزمایشی · درآمد خدمات طراحی", categoryId: category("درآمد خدمات"), counterpartyName: "مشتری (نمونه)", paymentStatus: "unknown", fundingClassification: null, allocationKind: "unknown", projectCode: null, notes: "نمونه آموزشی: خدمت تحویل شده، اما مبلغ و تخصیص پروژه عمداً خالی مانده تا در فرم تکمیل شوند." },
  ] as const;
  const sampleExists = await db.select({ id: schema.transactions.id }).from(schema.transactions).where(and(eq(schema.transactions.companyId, company.id), eq(schema.transactions.source, "sample"))).limit(1);
  if (sampleExists.length && !refresh) {
    console.log("پیش‌نویس‌های نمونه از قبل موجودند؛ برای بازنشانی آن‌ها pnpm db:seed:samples:refresh را اجرا کنید.");
  } else {
    await db.transaction(async (tx) => {
      for (const data of rows) {
        const { projectCode, ...values } = data;
        const [existing] = await tx.select({ id: schema.transactions.id }).from(schema.transactions).where(and(eq(schema.transactions.companyId, company.id), eq(schema.transactions.source, "sample"), eq(schema.transactions.description, data.description))).limit(1);
        const transactionValues = { companyId: company.id, ...values, status: "draft", source: "sample", createdBy: owner?.id ?? "local-sample-seed" };
        const transactionId = existing
          ? (await tx.update(schema.transactions).set(transactionValues).where(eq(schema.transactions.id, existing.id)).returning({ id: schema.transactions.id }))[0].id
          : (await tx.insert(schema.transactions).values(transactionValues).returning({ id: schema.transactions.id }))[0].id;
        await tx.delete(schema.transactionAllocations).where(eq(schema.transactionAllocations.transactionId, transactionId));
        const projectId = projectCode ? project(projectCode) : null;
        if (projectId && data.allocationKind !== "unknown") await tx.insert(schema.transactionAllocations).values({ transactionId, projectId, basisPoints: 10_000 });
      }
    });
    console.log("سه پیش‌نویس آزمایشی آماده شد؛ هیچ‌کدام ثبت حسابداری نشده‌اند.");
  }
} finally { await client.close(); }
