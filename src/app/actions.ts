"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { and, desc, eq, ilike, inArray, max, notInArray, or } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { amountToRials, normalizeDigits, transactionDraftSchema } from "@/lib/transaction";
import { getApprovalBlockReason } from "@/lib/approval";
import { paymentStatusFromSettlements, settlementInputSchema } from "@/lib/settlement";
import { jalaliInputToIso } from "@/lib/jalali";
import { linkPaymentReceipt, recordSettlement } from "@/lib/settlement-writes";
import { validateTransferAccounts } from "@/lib/financial-accounts";

export type ActionState = { error?: string };

async function requireOwner() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  return session;
}

export async function createProject(formData: FormData) {
  const session = await requireOwner();
  const nameFa = String(formData.get("name") ?? "").trim();
  if (nameFa.length < 2 || nameFa.length > 80) return;
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return;
  const [project] = await db.insert(schema.projects).values({ companyId: company.id, code: `CUSTOM_${randomUUID().slice(0, 8).toUpperCase()}`, nameFa }).returning({ id: schema.projects.id });
  await db.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "project", entityId: project.id, action: "created", afterJson: { nameFa } });
  revalidatePath("/settings"); revalidatePath("/transactions/new");
}

export type NameEditState = { error?: string; saved?: boolean };
export async function renameProject(id: string, _previous: NameEditState, formData: FormData): Promise<NameEditState> {
  const session = await requireOwner();
  const nameFa = String(formData.get("name") ?? "").trim();
  if (nameFa.length < 2 || nameFa.length > 80) return { error: "نام باید بین ۲ تا ۸۰ نویسه باشد." };
  const db = getDb();
  const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
  if (!project) return { error: "پروژه پیدا نشد." };
  if (project.nameFa === nameFa) return { saved: true };
  const [duplicate] = await db.select({ id: schema.projects.id }).from(schema.projects).where(and(eq(schema.projects.companyId, project.companyId), eq(schema.projects.nameFa, nameFa))).limit(1);
  if (duplicate) return { error: "پروژه‌ای با همین نام از قبل وجود دارد." };
  await db.update(schema.projects).set({ nameFa }).where(eq(schema.projects.id, id));
  await db.insert(schema.auditEvents).values({ companyId: project.companyId, actorId: session.user.id, entityType: "project", entityId: id, action: "renamed", beforeJson: { nameFa: project.nameFa }, afterJson: { nameFa } });
  revalidatePath("/"); revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions"); revalidatePath("/reports");
  return { saved: true };
}

export async function updateCompanyName(_previous: NameEditState, formData: FormData): Promise<NameEditState> {
  const session = await requireOwner();
  const displayName = String(formData.get("name") ?? "").trim();
  if (displayName.length < 2 || displayName.length > 100) return { error: "نام نمایشی باید بین ۲ تا ۱۰۰ نویسه باشد." };
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return { error: "اطلاعات شرکت پیدا نشد." };
  if (company.displayName === displayName) return { saved: true };
  await db.update(schema.companies).set({ displayName }).where(eq(schema.companies.id, company.id));
  await db.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "company", entityId: company.id, action: "display_name_changed", beforeJson: { displayName: company.displayName }, afterJson: { displayName } });
  revalidatePath("/"); revalidatePath("/settings"); revalidatePath("/reports");
  return { saved: true };
}

export async function createCategory(formData: FormData) {
  const session = await requireOwner();
  const nameFa = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "");
  if (nameFa.length < 2 || nameFa.length > 80 || !["expense", "income"].includes(kind)) return;
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return;
  // Values below 100 are reserved for the built-in starter categories.
  const [{ maximumOrder }] = await db.select({ maximumOrder: max(schema.categories.sortOrder) }).from(schema.categories).where(eq(schema.categories.companyId, company.id));
  const [category] = await db.insert(schema.categories).values({ companyId: company.id, nameFa, kind, defaultAccountId: null, sortOrder: Math.max(100, (maximumOrder ?? 99) + 1) }).onConflictDoNothing().returning({ id: schema.categories.id });
  if (category) await db.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "category", entityId: category.id, action: "created", afterJson: { nameFa, kind } });
  revalidatePath("/settings"); revalidatePath("/transactions/new");
}

export type CategoryNameState = { error?: string; saved?: boolean };
export async function renameCategory(id: string, _previous: CategoryNameState, formData: FormData): Promise<CategoryNameState> {
  const session = await requireOwner();
  const nameFa = String(formData.get("name") ?? "").trim();
  if (nameFa.length < 2 || nameFa.length > 80) return { error: "نام دسته باید بین ۲ تا ۸۰ نویسه باشد." };
  const db = getDb();
  const [category] = await db.select().from(schema.categories).where(eq(schema.categories.id, id)).limit(1);
  if (!category) return { error: "دسته‌بندی پیدا نشد." };
  if (category.nameFa === nameFa) return { saved: true };
  const [duplicate] = await db.select({ id: schema.categories.id }).from(schema.categories).where(and(eq(schema.categories.companyId, category.companyId), eq(schema.categories.kind, category.kind), eq(schema.categories.nameFa, nameFa))).limit(1);
  if (duplicate) return { error: "دسته‌ای با همین نام و همین نوع از قبل وجود دارد." };
  await db.update(schema.categories).set({ nameFa }).where(eq(schema.categories.id, id));
  await db.insert(schema.auditEvents).values({ companyId: category.companyId, actorId: session.user.id, entityType: "category", entityId: id, action: "renamed", beforeJson: { nameFa: category.nameFa }, afterJson: { nameFa } });
  revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions");
  return { saved: true };
}

export type ContactActionState = { error?: string; saved?: boolean };
export async function createContact(_previous: ContactActionState, formData: FormData): Promise<ContactActionState> {
  const session = await requireOwner();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const contactType = String(formData.get("contactType") ?? "");
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (displayName.length < 2 || displayName.length > 160) return { error: "نام طرف‌حساب باید بین ۲ تا ۱۶۰ نویسه باشد." };
  if (!["founder", "partner", "supplier", "customer", "other"].includes(contactType)) return { error: "نوع طرف‌حساب معتبر نیست." };
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "ایمیل را بررسی کن." };
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return { error: "اطلاعات شرکت پیدا نشد." };
  const [duplicate] = await db.select({ id: schema.contacts.id }).from(schema.contacts).where(and(eq(schema.contacts.companyId, company.id), eq(schema.contacts.displayName, displayName), eq(schema.contacts.contactType, contactType))).limit(1);
  if (duplicate) return { error: "طرف‌حسابی با همین نام و نوع از قبل وجود دارد." };
  const [contact] = await db.insert(schema.contacts).values({ companyId: company.id, displayName, contactType, email: email || null, phone: phone || null, active: true }).returning({ id: schema.contacts.id });
  await db.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "contact", entityId: contact.id, action: "created", afterJson: { displayName, contactType } });
  revalidatePath("/settings"); revalidatePath("/transactions/new");
  return { saved: true };
}

export async function setContactActive(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  const db = getDb();
  const [contact] = await db.select().from(schema.contacts).where(eq(schema.contacts.id, id)).limit(1);
  if (!contact || contact.active === active) return;
  await db.update(schema.contacts).set({ active }).where(eq(schema.contacts.id, id));
  await db.insert(schema.auditEvents).values({ companyId: contact.companyId, actorId: session.user.id, entityType: "contact", entityId: id, action: active ? "activated" : "deactivated", beforeJson: { active: contact.active }, afterJson: { active } });
  revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions");
}

export type FinancialAccountState = { error?: string; saved?: boolean };
export async function createFinancialAccount(_previous: FinancialAccountState, formData: FormData): Promise<FinancialAccountState> {
  const session = await requireOwner();
  const kind = String(formData.get("kind") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const bankName = String(formData.get("bankName") ?? "").trim();
  const identifierLastFour = normalizeDigits(String(formData.get("identifierLastFour") ?? "")).replace(/\D/g, "");
  if (!(["cash", "bank"] as const).includes(kind as "cash" | "bank")) return { error: "نوع حساب را انتخاب کن." };
  if (name.length < 2 || name.length > 100) return { error: "نام حساب باید بین ۲ تا ۱۰۰ نویسه باشد." };
  if (kind === "bank" && bankName.length < 2) return { error: "نام بانک را وارد کن." };
  if (identifierLastFour && !/^\d{4}$/.test(identifierLastFour)) return { error: "برای شناسه حساب فقط چهار رقم پایانی را وارد کن." };
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return { error: "اطلاعات شرکت پیدا نشد." };
  const [account] = await db.insert(schema.financialAccounts).values({
    companyId: company.id, kind, name, bankName: kind === "bank" ? bankName : null,
    identifierLastFour: identifierLastFour || null,
  }).onConflictDoNothing().returning({ id: schema.financialAccounts.id });
  if (!account) return { error: "حسابی با این نام از قبل وجود دارد." };
  await db.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "financial_account", entityId: account.id, action: "created", afterJson: { kind, name, bankName: kind === "bank" ? bankName : null, identifierLastFour: identifierLastFour || null } });
  revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions");
  return { saved: true };
}

export async function renameFinancialAccount(id: string, _previous: NameEditState, formData: FormData): Promise<NameEditState> {
  const session = await requireOwner();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 100) return { error: "نام حساب باید بین ۲ تا ۱۰۰ نویسه باشد." };
  const db = getDb();
  const [account] = await db.select().from(schema.financialAccounts).where(eq(schema.financialAccounts.id, id)).limit(1);
  if (!account) return { error: "حساب پیدا نشد." };
  const [duplicate] = await db.select({ id: schema.financialAccounts.id }).from(schema.financialAccounts).where(and(eq(schema.financialAccounts.companyId, account.companyId), eq(schema.financialAccounts.name, name))).limit(1);
  if (duplicate && duplicate.id !== id) return { error: "حسابی با همین نام وجود دارد." };
  if (account.name !== name) {
    await db.update(schema.financialAccounts).set({ name }).where(eq(schema.financialAccounts.id, id));
    await db.insert(schema.auditEvents).values({ companyId: account.companyId, actorId: session.user.id, entityType: "financial_account", entityId: id, action: "renamed", beforeJson: { name: account.name }, afterJson: { name } });
  }
  revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions");
  return { saved: true };
}

export async function setFinancialAccountActive(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  const db = getDb();
  const [account] = await db.select().from(schema.financialAccounts).where(eq(schema.financialAccounts.id, id)).limit(1);
  if (!account || account.active === active) return;
  await db.update(schema.financialAccounts).set({ active }).where(eq(schema.financialAccounts.id, id));
  await db.insert(schema.auditEvents).values({ companyId: account.companyId, actorId: session.user.id, entityType: "financial_account", entityId: id, action: active ? "activated" : "deactivated", beforeJson: { active: account.active }, afterJson: { active } });
  revalidatePath("/settings"); revalidatePath("/transactions/new"); revalidatePath("/transactions");
}


export type ApprovalActionState = { error?: string };
export async function approveTransactionDraft(id: string, _previous: ApprovalActionState, _formData: FormData): Promise<ApprovalActionState> {
  void _previous; void _formData;
  const session = await requireOwner();
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, id)).limit(1);
  if (!transaction) return { error: "تراکنش پیدا نشد." };
  if (!(["draft", "needs_info"].includes(transaction.status))) return { error: "این مورد دیگر پیش‌نویس قابل تأیید نیست." };
  const allocations = await db.select().from(schema.transactionAllocations).where(eq(schema.transactionAllocations.transactionId, id));
  const settlements = await db.select({ amountIrr: schema.settlements.amountIrr }).from(schema.settlements).where(eq(schema.settlements.transactionId, id));
  const settledIrr = settlements.reduce((sum, settlement) => sum + settlement.amountIrr, 0n);
  const accountError = transaction.kind === "transfer" ? await validateTransferAccounts(db, transaction.companyId, transaction.sourceFinancialAccountId ?? "", transaction.destinationFinancialAccountId ?? "") : null;
  if (accountError) return { error: accountError };
  const blockReason = getApprovalBlockReason(transaction, allocations.map((allocation) => allocation.basisPoints), settledIrr);
  if (blockReason) return { error: blockReason };
  await db.transaction(async (tx) => {
    await tx.update(schema.transactions).set({ status: "approved", updatedAt: new Date() }).where(eq(schema.transactions.id, id));
    await tx.insert(schema.auditEvents).values({ companyId: transaction.companyId, actorId: session.user.id, entityType: "transaction", entityId: id, action: "draft_approved", beforeJson: { status: transaction.status }, afterJson: { status: "approved", journalCreated: false } });
  });
  revalidatePath("/"); revalidatePath("/transactions"); revalidatePath(`/transactions/${id}`);
  redirect(`/transactions/${id}`);
}

export async function addSettlement(id: string, _previous: ApprovalActionState, formData: FormData): Promise<ApprovalActionState> {
  void _previous;
  const session = await requireOwner();
  const parsed = settlementInputSchema.safeParse({
    settlementDate: formData.get("settlementDate"), amount: formData.get("amount"), unit: formData.get("unit"),
    payerName: formData.get("payerName") || "", notes: formData.get("notes") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "اطلاعات پرداخت یا دریافت را بررسی کن." };
  const data = parsed.data;
  const settlementDate = jalaliInputToIso(data.settlementDate);
  if (!settlementDate) return { error: "تاریخ شمسی را به شکل ۱۴۰۵/۰۱/۰۱ وارد کن." };
  let amountIrr: bigint;
  try { amountIrr = amountToRials(data.amount, data.unit); }
  catch (error) { return { error: error instanceof Error ? error.message : "مبلغ تسویه نامعتبر است." }; }

  const db = getDb();
  const result = await recordSettlement(db, { transactionId: id, actorId: session.user.id, settlementDate, amountIrr, payerName: data.payerName, notes: data.notes });
  if ("error" in result) return { error: result.error };
  revalidatePath("/"); revalidatePath("/transactions"); revalidatePath(`/transactions/${id}`); revalidatePath("/reports");
  redirect(`/transactions/${id}`);
}

export async function linkPaymentReceiptDraft(id: string, _previous: ApprovalActionState, formData: FormData): Promise<ApprovalActionState> {
  void _previous;
  const session = await requireOwner();
  const targetId = String(formData.get("targetTransactionId") ?? "");
  const db = getDb();
  const result = await linkPaymentReceipt(db, { sourceId: id, targetId, actorId: session.user.id });
  if ("error" in result) return { error: result.error };
  revalidatePath("/transactions"); revalidatePath(`/transactions/${id}`); revalidatePath(`/transactions/${result.targetId}`); revalidatePath("/"); revalidatePath("/reports");
  redirect(`/transactions/${id}`);
}

export async function reopenApprovedTransaction(id: string, _previous: ApprovalActionState, _formData: FormData): Promise<ApprovalActionState> {
  void _previous; void _formData;
  const session = await requireOwner();
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, id)).limit(1);
  if (!transaction || transaction.status !== "approved") return { error: "فقط تراکنش تأییدشده و هنوز ثبت‌حساب‌نشده قابل بازگشت است." };
  await db.transaction(async (tx) => {
    await tx.update(schema.transactions).set({ status: "draft", updatedAt: new Date() }).where(eq(schema.transactions.id, id));
    await tx.insert(schema.auditEvents).values({ companyId: transaction.companyId, actorId: session.user.id, entityType: "transaction", entityId: id, action: "approval_reopened", beforeJson: { status: "approved" }, afterJson: { status: "draft" } });
  });
  revalidatePath("/"); revalidatePath("/transactions"); revalidatePath(`/transactions/${id}`);
  redirect(`/transactions/${id}`);
}

export type MockDataState = { error?: string; message?: string };
export async function seedLocalMockDataFor(_userId: string): Promise<MockDataState> {
  void _userId;
  return { error: "مجموعهٔ دمو فقط با فرمان محدودشدهٔ `pnpm db:seed:demo` بازسازی می‌شود." };
}

export async function seedLocalMockData(): Promise<MockDataState> {
  await requireOwner();
  return { error: "برای بازسازی مستقل محیط دمو، فرمان `pnpm db:seed:demo` را در ترمینال اجرا کن." };
}

export async function setProjectActive(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  const db = getDb();
  const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
  if (!project || (project.isGeneral && !active) || project.active === active) return;
  await db.update(schema.projects).set({ active }).where(eq(schema.projects.id, id));
  await db.insert(schema.auditEvents).values({ companyId: project.companyId, actorId: session.user.id, entityType: "project", entityId: id, action: active ? "activated" : "deactivated", beforeJson: { active: project.active }, afterJson: { active } });
  revalidatePath("/settings"); revalidatePath("/transactions/new");
}

export async function setCategoryActive(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  const db = getDb();
  const [category] = await db.select().from(schema.categories).where(eq(schema.categories.id, id)).limit(1);
  if (!category || category.active === active) return;
  await db.update(schema.categories).set({ active }).where(eq(schema.categories.id, id));
  await db.insert(schema.auditEvents).values({ companyId: category.companyId, actorId: session.user.id, entityType: "category", entityId: id, action: active ? "activated" : "deactivated", beforeJson: { active: category.active }, afterJson: { active } });
  revalidatePath("/settings"); revalidatePath("/transactions/new");
}

function readAllocations(formData: FormData) {
  try { const value = JSON.parse(String(formData.get("allocationsJson") || "[]")); return Array.isArray(value) ? value : null; }
  catch { return null; }
}
export async function createTransactionDraft(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const allocations = readAllocations(formData);
  if (!allocations) return { error: "تخصیص پروژه‌ها معتبر نیست." };
  const input = transactionDraftSchema.safeParse({
    kind: formData.get("kind"), recognitionDate: formData.get("recognitionDate") || "", amount: formData.get("amount") || "", unit: formData.get("unit"),
    description: formData.get("description"), categoryId: formData.get("categoryId") || "", contactId: formData.get("contactId") || "", allocationMode: formData.get("allocationMode") || "unknown", allocations, paymentStatus: formData.get("paymentStatus"),
    counterpartyName: formData.get("counterpartyName") || "", notes: formData.get("notes") || "", fundingClassification: formData.get("fundingClassification") || "",
    sourceFinancialAccountId: formData.get("sourceFinancialAccountId") || "", destinationFinancialAccountId: formData.get("destinationFinancialAccountId") || "",
  });
  if (!input.success) return { error: input.error.issues[0]?.message ?? "اطلاعات واردشده را بررسی کنید." };
  const data = input.data;
  const recognitionDate = data.recognitionDate ? jalaliInputToIso(data.recognitionDate) : null;
  if (data.recognitionDate && !recognitionDate) return { error: "تاریخ شمسی را به شکل ۱۴۰۵/۰۱/۰۱ وارد کنید." };
  let amountIrr: bigint | null = null;
  if (data.amount) {
    try { amountIrr = amountToRials(data.amount, data.unit); } catch (error) { return { error: error instanceof Error ? error.message : "مبلغ نامعتبر است." }; }
  }
  const approveOnSave = formData.get("intent") === "approve";
  if (approveOnSave) {
    const reason = getApprovalBlockReason({ kind: data.kind, description: data.description, recognitionDate, amountIrr, categoryId: data.categoryId || null, fundingClassification: data.fundingClassification || null, allocationKind: data.allocationMode, paymentStatus: data.paymentStatus, sourceFinancialAccountId: data.sourceFinancialAccountId || null, destinationFinancialAccountId: data.destinationFinancialAccountId || null }, data.allocations.map((allocation) => allocation.basisPoints));
    if (reason) return { error: reason };
  }
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return { error: "اطلاعات شرکت آماده نیست. دستور راه‌اندازی محلی را اجرا کنید." };
  const created = await db.transaction(async (tx) => {
    const accountError = data.kind === "transfer" ? await validateTransferAccounts(tx, company.id, data.sourceFinancialAccountId || "", data.destinationFinancialAccountId || "") : null;
    if (accountError) return { error: accountError } as const;
    const [contact] = data.contactId ? await tx.select({ id: schema.contacts.id, displayName: schema.contacts.displayName }).from(schema.contacts).where(and(eq(schema.contacts.id, data.contactId), eq(schema.contacts.companyId, company.id), eq(schema.contacts.active, true))).limit(1) : [];
    if (data.contactId && !contact) return { error: "طرف‌حساب انتخاب‌شده فعال نیست یا به این شرکت تعلق ندارد." } as const;
    if (data.allocations.length) {
      const validProjects = await tx.select({ id: schema.projects.id }).from(schema.projects).where(and(eq(schema.projects.companyId, company.id), inArray(schema.projects.id, data.allocations.map((allocation) => allocation.projectId))));
      if (validProjects.length !== data.allocations.length) return { error: "یکی از پروژه‌های انتخاب‌شده معتبر نیست." } as const;
    }
    const [transaction] = await tx.insert(schema.transactions).values({
      companyId: company.id, kind: data.kind, status: approveOnSave ? "approved" : "draft", recognitionDate, amountIrr,
      enteredAmount: data.amount || null, enteredUnit: data.amount ? data.unit : null, description: data.description,
      categoryId: data.categoryId || null, contactId: data.contactId || null, counterpartyName: data.counterpartyName || contact?.displayName || null, paymentStatus: data.paymentStatus,
      fundingClassification: data.fundingClassification || null, allocationKind: data.allocationMode, source: "manual",
      sourceFinancialAccountId: data.kind === "transfer" ? data.sourceFinancialAccountId || null : null, destinationFinancialAccountId: data.kind === "transfer" ? data.destinationFinancialAccountId || null : null,
      notes: data.notes || null, createdBy: session.user.id,
    }).returning({ id: schema.transactions.id });
    if (data.allocations.length) await tx.insert(schema.transactionAllocations).values(data.allocations.map((allocation) => ({ transactionId: transaction.id, projectId: allocation.projectId, basisPoints: allocation.basisPoints })));
    await tx.insert(schema.auditEvents).values({ companyId: company.id, actorId: session.user.id, entityType: "transaction", entityId: transaction.id, action: approveOnSave ? "approved_on_creation" : "draft_created", afterJson: { kind: data.kind, status: approveOnSave ? "approved" : "draft", hasAmount: amountIrr !== null, hasRecognitionDate: recognitionDate !== null, journalCreated: false } });
    return transaction;
  });
  if ("error" in created) return { error: created.error };
  redirect(`/transactions/${created.id}`);
}

export async function updateTransactionDraft(id: string, _previous: ActionState, formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const allocations = readAllocations(formData);
  if (!allocations) return { error: "تخصیص پروژه‌ها معتبر نیست." };
  const input = transactionDraftSchema.safeParse({
    kind: formData.get("kind"), recognitionDate: formData.get("recognitionDate") || "", amount: formData.get("amount") || "", unit: formData.get("unit"),
    description: formData.get("description"), categoryId: formData.get("categoryId") || "", contactId: formData.get("contactId") || "", allocationMode: formData.get("allocationMode") || "unknown", allocations, paymentStatus: formData.get("paymentStatus"),
    counterpartyName: formData.get("counterpartyName") || "", notes: formData.get("notes") || "", fundingClassification: formData.get("fundingClassification") || "",
    sourceFinancialAccountId: formData.get("sourceFinancialAccountId") || "", destinationFinancialAccountId: formData.get("destinationFinancialAccountId") || "",
  });
  if (!input.success) return { error: input.error.issues[0]?.message ?? "اطلاعات واردشده را بررسی کنید." };
  const data = input.data;
  const recognitionDate = data.recognitionDate ? jalaliInputToIso(data.recognitionDate) : null;
  if (data.recognitionDate && !recognitionDate) return { error: "تاریخ شمسی را به شکل ۱۴۰۵/۰۱/۰۱ وارد کنید." };
  let amountIrr: bigint | null = null;
  if (data.amount) { try { amountIrr = amountToRials(data.amount, data.unit); } catch (error) { return { error: error instanceof Error ? error.message : "مبلغ نامعتبر است." }; } }
  const db = getDb();
  const result = await db.transaction(async (tx) => {
    // Serialize draft amount/type edits with settlement writes. Otherwise an
    // edit could validate against an old settlement total while a payment is
    // being committed concurrently.
    const [before] = await tx.select().from(schema.transactions).where(eq(schema.transactions.id, id)).limit(1).for("update");
    if (!before || !["draft", "needs_info"].includes(before.status)) return { error: "فقط پیش‌نویس قابل ویرایش است." };
    const accountError = data.kind === "transfer" ? await validateTransferAccounts(tx, before.companyId, data.sourceFinancialAccountId || "", data.destinationFinancialAccountId || "") : null;
    if (accountError) return { error: accountError };
    const [contact] = data.contactId ? await tx.select({ id: schema.contacts.id, displayName: schema.contacts.displayName }).from(schema.contacts).where(and(eq(schema.contacts.id, data.contactId), eq(schema.contacts.companyId, before.companyId), or(eq(schema.contacts.active, true), eq(schema.contacts.id, before.contactId ?? "00000000-0000-0000-0000-000000000000")))).limit(1) : [];
    if (data.contactId && !contact) return { error: "طرف‌حساب انتخاب‌شده فعال نیست یا به این شرکت تعلق ندارد." };
    const settlementRows = await tx.select({ amountIrr: schema.settlements.amountIrr }).from(schema.settlements).where(eq(schema.settlements.transactionId, id));
    const settledIrr = settlementRows.reduce((sum, settlement) => sum + settlement.amountIrr, 0n);
    if (settlementRows.length && before.kind !== data.kind) return { error: "نوع این تراکنش را بعد از ثبت پرداخت نمی‌توان تغییر داد." };
    if (settledIrr > 0n && (amountIrr === null || settledIrr > amountIrr)) return { error: "مبلغ جدید از پرداخت‌های ثبت‌شده کمتر است؛ مبلغ را اصلاح کن یا سابقهٔ پرداخت را نگه دار." };
    if (data.allocations.length) {
      const validProjects = await tx.select({ id: schema.projects.id }).from(schema.projects).where(and(eq(schema.projects.companyId, before.companyId), inArray(schema.projects.id, data.allocations.map((allocation) => allocation.projectId))));
      if (validProjects.length !== data.allocations.length) return { error: "یکی از پروژه‌های انتخاب‌شده معتبر نیست." };
    }
    const [updated] = await tx.update(schema.transactions).set({
      kind: data.kind, recognitionDate, amountIrr, enteredAmount: data.amount || null, enteredUnit: data.amount ? data.unit : null,
      description: data.description, categoryId: data.categoryId || null, contactId: data.contactId || null, counterpartyName: data.counterpartyName || contact?.displayName || null,
      paymentStatus: settledIrr > 0n && amountIrr !== null ? paymentStatusFromSettlements(amountIrr, settledIrr) : data.paymentStatus, fundingClassification: data.fundingClassification || null,
      sourceFinancialAccountId: data.kind === "transfer" ? data.sourceFinancialAccountId || null : null, destinationFinancialAccountId: data.kind === "transfer" ? data.destinationFinancialAccountId || null : null,
      allocationKind: data.allocationMode, notes: data.notes || null, updatedAt: new Date(),
    }).where(eq(schema.transactions.id, id)).returning({ id: schema.transactions.id });
    await tx.delete(schema.transactionAllocations).where(eq(schema.transactionAllocations.transactionId, id));
    if (data.allocations.length) await tx.insert(schema.transactionAllocations).values(data.allocations.map((allocation) => ({ transactionId: id, projectId: allocation.projectId, basisPoints: allocation.basisPoints })));
    await tx.insert(schema.auditEvents).values({ companyId: before.companyId, actorId: session.user.id, entityType: "transaction", entityId: id, action: "draft_updated", beforeJson: { kind: before.kind, description: before.description }, afterJson: { kind: data.kind, description: data.description, amountIrr: amountIrr?.toString() ?? null } });
    return { id: updated.id };
  });
  if ("error" in result) return { error: result.error };
  redirect(`/transactions/${result.id}`);
}

export async function getTransactionRows(filters?: { kind?: string; status?: string; search?: string; categoryId?: string; projectId?: string; paymentStatus?: string; documents?: string }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const db = getDb();
  const conditions = [];
  if (filters?.kind) conditions.push(eq(schema.transactions.kind, filters.kind));
  if (filters?.status) conditions.push(eq(schema.transactions.status, filters.status));
  if (filters?.paymentStatus) conditions.push(eq(schema.transactions.paymentStatus, filters.paymentStatus));
  if (filters?.categoryId) conditions.push(eq(schema.transactions.categoryId, filters.categoryId));
  if (filters?.projectId) {
    const projectTransactionRows = await db.select({ transactionId: schema.transactionAllocations.transactionId }).from(schema.transactionAllocations).where(eq(schema.transactionAllocations.projectId, filters.projectId));
    const ids = [...new Set(projectTransactionRows.map((row) => row.transactionId))];
    if (!ids.length) return [];
    conditions.push(inArray(schema.transactions.id, ids));
  }
  if (filters?.documents === "yes" || filters?.documents === "no") {
    const documentRows = await db.select({ transactionId: schema.documents.transactionId }).from(schema.documents).where(eq(schema.documents.status, "ready"));
    const ids = [...new Set(documentRows.map((row) => row.transactionId))];
    if (filters.documents === "yes") {
      if (!ids.length) return [];
      conditions.push(inArray(schema.transactions.id, ids));
    } else if (ids.length) conditions.push(notInArray(schema.transactions.id, ids));
  }
  if (filters?.search?.trim()) conditions.push(or(ilike(schema.transactions.description, `%${filters.search.trim()}%`), ilike(schema.transactions.counterpartyName, `%${filters.search.trim()}%`))!);
  return db.select({ transaction: schema.transactions, category: schema.categories.nameFa }).from(schema.transactions)
    .leftJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.transactions.createdAt)).limit(100);
}

export async function getTransactionFilterOptions() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  if (!company) return { projects: [], categories: [] };
  const [projects, categories] = await Promise.all([
    db.select({ id: schema.projects.id, nameFa: schema.projects.nameFa }).from(schema.projects).where(eq(schema.projects.companyId, company.id)).orderBy(schema.projects.nameFa),
    db.select({ id: schema.categories.id, nameFa: schema.categories.nameFa, kind: schema.categories.kind }).from(schema.categories).where(eq(schema.categories.companyId, company.id)).orderBy(schema.categories.sortOrder),
  ]);
  return { projects, categories };
}
