import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { TransactionForm } from "@/components/transactions/transaction-form";
export default async function NewTransactionPage() {
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  const projects = company ? await db.select({ id: schema.projects.id, name: schema.projects.nameFa, code: schema.projects.code }).from(schema.projects).where(and(eq(schema.projects.companyId, company.id), eq(schema.projects.active, true))).orderBy(schema.projects.code) : [];
  const categories = company ? await db.select({ id: schema.categories.id, name: schema.categories.nameFa, kind: schema.categories.kind }).from(schema.categories).where(and(eq(schema.categories.companyId, company.id), eq(schema.categories.active, true))).orderBy(schema.categories.sortOrder) : [];
  const contacts = company ? await db.select({ id: schema.contacts.id, name: schema.contacts.displayName }).from(schema.contacts).where(and(eq(schema.contacts.companyId, company.id), eq(schema.contacts.active, true))).orderBy(schema.contacts.displayName) : [];
  const financialAccounts = company ? await db.select({ id: schema.financialAccounts.id, name: schema.financialAccounts.name, kind: schema.financialAccounts.kind, bankName: schema.financialAccounts.bankName, identifierLastFour: schema.financialAccounts.identifierLastFour, active: schema.financialAccounts.active }).from(schema.financialAccounts).where(and(eq(schema.financialAccounts.companyId, company.id), eq(schema.financialAccounts.active, true))).orderBy(schema.financialAccounts.name) : [];
  return <div className="mx-auto max-w-[920px] space-y-6"><div><Link href="/transactions" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary"><ArrowRight className="h-4 w-4" />تراکنش‌ها</Link><div className="mt-4 flex items-end justify-between"><div><h1 className="text-2xl font-extrabold">تراکنش جدید</h1><p className="mt-2 text-sm text-muted-foreground">اطلاعاتی را که می‌دانید وارد کنید؛ موارد نامشخص می‌توانند خالی بمانند.</p></div><span className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary">پیش‌نویس</span></div></div><TransactionForm projects={projects} expenseCategories={categories.filter((c) => c.kind === "expense")} incomeCategories={categories.filter((c) => c.kind === "income")} contacts={contacts} financialAccounts={financialAccounts} /></div>;
}
