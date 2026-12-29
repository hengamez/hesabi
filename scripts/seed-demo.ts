import { createHash, randomUUID } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/lib/db/schema";
import { env } from "../src/lib/env";
import { localEnvironmentMarker, localEnvironmentRoot } from "../src/lib/local-environment";

if (env.APP_ENV !== "demo" || env.DATABASE_PROVIDER !== "local" || env.STORAGE_PROVIDER !== "local") throw new Error("Refusing demo seed: explicitly set APP_ENV=demo with local PGlite and local storage.");
if (!env.PGLITE_DATA_DIR || !env.LOCAL_DOCUMENTS_DIR) throw new Error("Demo database and document paths must be explicitly configured.");
const root = localEnvironmentRoot("demo");
const dbDir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
const docsDir = path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR);
if (dbDir !== path.join(root, "postgres") || docsDir !== path.join(root, "documents")) throw new Error("Refusing demo seed because configured paths do not point only to .local-data/demo.");
if (existsSync(root) && lstatSync(root).isSymbolicLink()) throw new Error("Refusing to reset a symlinked demo directory.");
for (const dir of [dbDir, docsDir]) if (existsSync(dir) && lstatSync(dir).isSymbolicLink()) throw new Error("Refusing to reset a symlinked demo database or document directory.");

// This destructive reset is intentionally reachable only through this explicit demo-only command.
rmSync(root, { recursive: true, force: true });
mkdirSync(dbDir, { recursive: true, mode: 0o700 });
mkdirSync(docsDir, { recursive: true, mode: 0o700 });
const client = new PGlite(dbDir);
try {
  await client.waitReady;
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });

  const company = (await db.insert(schema.companies).values({ legalName: "YouX Studio (Demo)", displayName: "YouX Studio" }).returning())[0];
  const projectIds = new Map<string, string>();
  for (const project of [
    { code: "GENERAL", nameFa: "هزینه‌های عمومی YouX", isGeneral: true },
    { code: "PEYDA", nameFa: "پیدا", isGeneral: false },
    { code: "TAKTIK", nameFa: "تاکتیک", isGeneral: false },
  ]) {
    const row = (await db.insert(schema.projects).values({ ...project, companyId: company.id }).returning())[0];
    projectIds.set(project.code, row.id);
  }
  const categoryIds = new Map<string, string>();
  const categoryDefinitions = [
    ["میزبانی و زیرساخت", "expense"], ["دامنه و اشتراک‌ها", "expense"], ["نرم‌افزار و ابزارها", "expense"],
    ["توسعه محصول", "expense"], ["طراحی و محتوا", "expense"], ["اجاره دفتر", "expense"],
    ["بازاریابی", "expense"], ["خدمات تخصصی", "expense"], ["کارمزد بانکی", "expense"],
    ["مالیات و امور حقوقی", "expense"], ["سایر هزینه‌ها", "expense"], ["درآمد خدمات", "income"], ["سایر درآمدها", "income"],
  ] as const;
  for (const [sortOrder, [nameFa, kind]] of categoryDefinitions.entries()) {
    const row = (await db.insert(schema.categories).values({ companyId: company.id, nameFa, kind, sortOrder }).returning())[0];
    categoryIds.set(nameFa, row.id);
  }

  const contactIds = new Map<string, string>();
  for (const contact of [
    { key: "founder", contactType: "founder", displayName: "مدیرعامل (نمونه)" },
    { key: "partner", contactType: "partner", displayName: "شریک (نمونه)" },
    { key: "server", contactType: "supplier", displayName: "ارائه‌دهندهٔ سرور (نمونه)" },
    { key: "landlord", contactType: "supplier", displayName: "مالک دفتر (نمونه)" },
    { key: "designer", contactType: "supplier", displayName: "طراح همکار (نمونه)" },
    { key: "customer", contactType: "customer", displayName: "مشتری تاکتیک (نمونه)" },
  ]) {
    const row = (await db.insert(schema.contacts).values({ companyId: company.id, contactType: contact.contactType, displayName: contact.displayName, notes: "رکورد ساختگی، صرفاً برای محیط دمو." }).returning())[0];
    contactIds.set(contact.key, row.id);
  }

  const accountIds = new Map<string, string>();
  for (const account of [
    { code: "DEMO-CASH", nameFa: "صندوق نمونه دمو", accountType: "asset" },
    { code: "DEMO-BANK-A", nameFa: "بانک نمونه الف", accountType: "asset" },
    { code: "DEMO-BANK-B", nameFa: "بانک نمونه ب", accountType: "asset" },
  ]) {
    const row = (await db.insert(schema.accounts).values({ companyId: company.id, ...account, isCashAccount: true }).returning())[0];
    accountIds.set(account.code, row.id);
  }

  const rows = [
    { key: "server", kind: "expense", date: "2026-05-31", amount: 30_000_000n, entered: "3", unit: "IRT", description: "هزینه سرور پیدا؛ بخشی پرداخت شخصی", category: "میزبانی و زیرساخت", contact: "server", payment: "partial", allocation: "single", projects: [["PEYDA", 10_000]], notes: "خدمت در ۱۴۰۵/۰۳/۱۰ دریافت شده و بخشی از آن پرداخت شده است." },
    { key: "shared", kind: "expense", date: "2026-06-23", amount: 90_000_000n, entered: "90,000,000", unit: "IRR", description: "طراحی مشترک پیدا و تاکتیک", category: "طراحی و محتوا", contact: "designer", payment: "unpaid", allocation: "shared", projects: [["PEYDA", 6_000], ["TAKTIK", 4_000]], notes: "تخصیص: ۶۰٪ پیدا و ۴۰٪ تاکتیک." },
    { key: "rent", kind: "expense", date: "2026-06-01", amount: 60_000_000n, entered: "6,000,000", unit: "IRT", description: "اجاره دفتر خرداد", category: "اجاره دفتر", contact: "landlord", payment: "unpaid", allocation: "company", projects: [["GENERAL", 10_000]], notes: "صورتحساب اجاره هنوز پرداخت نشده است." },
    { key: "income", kind: "income", date: "2026-06-08", amount: 75_000_000n, entered: "7,500,000", unit: "IRT", description: "درآمد طراحی رابط تاکتیک", category: "درآمد خدمات", contact: "customer", payment: "partial", allocation: "single", projects: [["TAKTIK", 10_000]], notes: "درآمد خدمات همراه با دریافت جزئی." },
    { key: "income-unknown", kind: "income", date: "2026-06-05", amount: null, entered: null, unit: null, description: "خدمت تحویل‌شده با مبلغ نامشخص", category: "درآمد خدمات", contact: "customer", payment: "unknown", allocation: "unknown", projects: [], notes: "مبلغ و تخصیص عمداً نامشخص مانده‌اند." },
    { key: "payable", kind: "payable", date: "2026-06-12", amount: 22_000_000n, entered: "2,200,000", unit: "IRT", description: "صورتحساب خدمات طراحی", category: "طراحی و محتوا", contact: "designer", payment: "unpaid", allocation: "single", projects: [["PEYDA", 10_000]], notes: "ماندهٔ صورتحساب پرداخت‌نشده است." },
    { key: "receivable", kind: "receivable", date: "2026-06-15", amount: 48_000_000n, entered: "4,800,000", unit: "IRT", description: "طلب از مشتری تاکتیک", category: "درآمد خدمات", contact: "customer", payment: "partial", allocation: "single", projects: [["TAKTIK", 10_000]], notes: "بخشی از طلب دریافت شده و مانده برقرار است." },
    { key: "loan", kind: "funding", date: "2026-06-16", amount: 50_000_000n, entered: "5,000,000", unit: "IRT", description: "وام از شریک", category: null, contact: "partner", payment: "not_applicable", funding: "loan_payable", allocation: "unknown", projects: [], notes: "طبقه‌بندی وام صریح است؛ سند حسابداری ساخته نشده." },
    { key: "capital", kind: "funding", date: "2026-06-25", amount: 15_000_000n, entered: "15,000,000", unit: "IRR", description: "آوردهٔ سرمایه‌ای شریک", category: null, contact: "partner", payment: "not_applicable", funding: "capital_contribution", allocation: "unknown", projects: [], notes: "طبقه‌بندی آورده صریح است؛ سند حسابداری ساخته نشده." },
    { key: "payment", kind: "payment", date: "2026-06-02", amount: 10_000_000n, entered: "1,000,000", unit: "IRT", description: "پرداخت بخشی از هزینه سرور", category: null, contact: "founder", payment: "not_applicable", allocation: "unknown", projects: [], notes: "پرداخت پیوندخورده به هزینهٔ سرور." },
    { key: "receipt", kind: "receipt", date: "2026-06-18", amount: 12_000_000n, entered: "1,200,000", unit: "IRT", description: "دریافت بخشی از طلب تاکتیک", category: null, contact: "customer", payment: "not_applicable", allocation: "unknown", projects: [], notes: "دریافت پیوندخورده به طلب مشتری." },
    { key: "transfer", kind: "transfer", date: "2026-06-21", amount: 20_000_000n, entered: "20,000,000", unit: "IRR", description: "انتقال بین دو حساب شرکت", category: null, contact: null, payment: "not_applicable", allocation: "unknown", projects: [], sourceAccount: "DEMO-BANK-A", destinationAccount: "DEMO-BANK-B", notes: "هر دو حساب در دمو مشخص‌اند؛ انتقال هنوز پیش‌نویس است." },
    { key: "refund", kind: "refund", date: "2026-06-22", amount: 3_000_000n, entered: "300,000", unit: "IRT", description: "بازپرداخت جزئی هزینه دامنه", category: null, contact: "server", payment: "not_applicable", allocation: "unknown", projects: [], related: "server", notes: "بازپرداخت جزئی به هزینهٔ اصلی پیوند دارد؛ بازبینی و تأیید لازم است." },
  ] as const;
  const txIds = new Map<string, string>();
  for (const row of rows) {
    const inserted = (await db.insert(schema.transactions).values({
      companyId: company.id, kind: row.kind, status: row.key === "payment" || row.key === "receipt" ? "approved" : "draft", recognitionDate: row.date,
      amountIrr: row.amount, enteredAmount: row.entered, enteredUnit: row.unit, description: row.description,
      categoryId: row.category ? categoryIds.get(row.category)! : null, contactId: row.contact ? contactIds.get(row.contact)! : null,
      counterpartyName: row.contact ? (await db.select({ name: schema.contacts.displayName }).from(schema.contacts).where(eq(schema.contacts.id, contactIds.get(row.contact)!)).limit(1))[0]?.name ?? null : null,
      paymentStatus: row.payment, fundingClassification: "funding" in row ? row.funding : null,
      allocationKind: row.allocation, relatedTransactionId: "related" in row ? txIds.get(row.related!) ?? null : null,
      sourceAccountId: "sourceAccount" in row ? accountIds.get(row.sourceAccount!) : null,
      destinationAccountId: "destinationAccount" in row ? accountIds.get(row.destinationAccount!) : null,
      source: "sample", notes: row.notes, createdBy: "demo-seed",
    }).returning())[0];
    txIds.set(row.key, inserted.id);
    for (const [code, basisPoints] of row.projects) await db.insert(schema.transactionAllocations).values({ transactionId: inserted.id, projectId: projectIds.get(code)!, basisPoints });
  }

  const settlementRows = [
    { target: "server", source: "payment", date: "2026-06-02", amount: 10_000_000n, direction: "outflow", contact: "founder", notes: "پرداخت از حساب شخصی؛ نوع تسویهٔ مؤسس در این دمو صرفاً جهت نمایش است." },
    { target: "income", source: null, date: "2026-06-10", amount: 25_000_000n, direction: "inflow", contact: "customer", notes: "دریافت اول نمونه." },
    { target: "income", source: null, date: "2026-06-18", amount: 12_000_000n, direction: "inflow", contact: "customer", notes: "دریافت دوم نمونه." },
    { target: "receivable", source: "receipt", date: "2026-06-18", amount: 12_000_000n, direction: "inflow", contact: "customer", notes: "دریافت پیوندخورده به طلب نمونه." },
    { target: "loan", source: null, date: "2026-06-16", amount: 50_000_000n, direction: "inflow", contact: "partner", notes: "دریافت وام از شریک." },
  ] as const;
  for (const settlement of settlementRows) {
    const targetId = txIds.get(settlement.target)!;
    await db.insert(schema.settlements).values({ transactionId: targetId, sourceTransactionId: settlement.source ? txIds.get(settlement.source)! : null, settlementDate: settlement.date, amountIrr: settlement.amount, direction: settlement.direction, contactId: contactIds.get(settlement.contact)!, notes: settlement.notes });
  }
  for (const sourceKey of ["payment", "receipt"] as const) {
    const sourceId = txIds.get(sourceKey)!;
    const targetId = txIds.get(sourceKey === "payment" ? "server" : "receivable")!;
    await db.update(schema.transactions).set({ relatedTransactionId: targetId }).where(eq(schema.transactions.id, sourceId));
  }

  const pdfText = (lines: string[]) => {
    const safe = lines.map((line) => line.replace(/[()\\]/g, "\\$&").replace(/[^\x20-\x7e]/g, "?"));
    const stream = ["BT", "/F1 16 Tf", "54 770 Td", ...safe.flatMap((line, index) => [index ? "0 -32 Td" : "", `(${line}) Tj`]).filter(Boolean), "ET"].join("\n");
    const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`];
    let pdf = "%PDF-1.4\n"; const offsets = [0];
    for (const [index, object] of objects.entries()) { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; }
    const xref = pdf.length; pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new TextEncoder().encode(pdf);
  };
  for (const doc of [
    { name: "فاکتور سرور پیدا (دمو).pdf", tx: "server", lines: ["YouX Studio DEMO INVOICE", "Mock server invoice for Peyda", "Amount: IRR 30,000,000", "DEMO DOCUMENT - NOT REAL"] },
    { name: "رسید پرداخت سرور (دمو).pdf", tx: "payment", lines: ["YouX Studio DEMO RECEIPT", "Mock partial founder-paid settlement", "Amount: IRR 10,000,000", "DEMO DOCUMENT - NOT REAL"] },
  ]) {
    const bytes = pdfText(doc.lines); const id = randomUUID(); const key = `1405/03/${id}`; const target = path.join(docsDir, key);
    mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 }); writeFileSync(target, bytes, { flag: "wx", mode: 0o600 });
    await db.insert(schema.documents).values({ id, companyId: company.id, transactionId: txIds.get(doc.tx)!, storageProvider: "local", objectKey: key, originalName: doc.name, mimeType: "application/pdf", sizeBytes: bytes.byteLength, sha256: createHash("sha256").update(bytes).digest("hex"), status: "ready", uploadedBy: "demo-seed" });
  }
  writeFileSync(path.join(root, ".youx-environment.json"), localEnvironmentMarker("demo"), { flag: "wx", mode: 0o600 });
  console.log(`Demo environment rebuilt independently with ${rows.length} clearly labeled demo transactions, contacts, accounts, settlements, projects, categories, and private sample PDFs. No opening balances or journal entries were created.`);
} catch (error) {
  console.error("Demo seed failed; only the demo directory may have been reset. Development and production paths were not opened.");
  throw error;
} finally { await client.close(); }
