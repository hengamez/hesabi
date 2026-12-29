import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowRight } from "lucide-react";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { getDb, schema } from "@/lib/db";
import { isoToJalali } from "@/lib/jalali";
export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const db = getDb();
  const [row] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, id)).limit(1);
  if (!row) notFound();
  if (!['draft','needs_info'].includes(row.status)) redirect(`/transactions/${id}`);
  const allocations = await db.select({projectId:schema.transactionAllocations.projectId,basisPoints:schema.transactionAllocations.basisPoints}).from(schema.transactionAllocations).where(eq(schema.transactionAllocations.transactionId,id));
  const company=await db.select().from(schema.companies).limit(1).then((rows)=>rows[0]);
  const projects=company?await db.select({id:schema.projects.id,name:schema.projects.nameFa,code:schema.projects.code}).from(schema.projects).where(eq(schema.projects.companyId,company.id)).orderBy(schema.projects.code):[];
  const categories=company?await db.select({id:schema.categories.id,name:schema.categories.nameFa,kind:schema.categories.kind}).from(schema.categories).where(eq(schema.categories.companyId,company.id)).orderBy(schema.categories.sortOrder):[];
  const contacts=company?await db.select({id:schema.contacts.id,name:schema.contacts.displayName}).from(schema.contacts).where(and(eq(schema.contacts.companyId,company.id),eq(schema.contacts.active,true))).orderBy(schema.contacts.displayName):[];
  const financialAccounts=company?await db.select({id:schema.financialAccounts.id,name:schema.financialAccounts.name,kind:schema.financialAccounts.kind,bankName:schema.financialAccounts.bankName,identifierLastFour:schema.financialAccounts.identifierLastFour,active:schema.financialAccounts.active}).from(schema.financialAccounts).where(eq(schema.financialAccounts.companyId,company.id)).orderBy(schema.financialAccounts.name):[];
  return <div className="mx-auto max-w-[920px] space-y-6"><div><Link href={`/transactions/${id}`} className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary"><ArrowRight className="h-4 w-4"/>بازگشت به تراکنش</Link><h1 className="mt-4 text-2xl font-extrabold">ویرایش پیش‌نویس</h1><p className="mt-2 text-sm text-muted-foreground">تغییرات با زمان و کاربر در سابقه ثبت می‌شوند. این مورد هنوز ثبت حسابداری نشده است.</p></div><TransactionForm projects={projects} contacts={contacts} financialAccounts={financialAccounts} expenseCategories={categories.filter((c)=>c.kind==="expense")} incomeCategories={categories.filter((c)=>c.kind==="income")} initial={{id,kind:row.kind,allocationMode:row.allocationKind as "unknown"|"company"|"single"|"shared",allocations:allocations,recognitionDate:row.recognitionDate?isoToJalali(row.recognitionDate):"",amount:row.enteredAmount??"",unit:(row.enteredUnit==="IRR"?"IRR":"IRT"),description:row.description,categoryId:row.categoryId??"",contactId:row.contactId??"",sourceFinancialAccountId:row.sourceFinancialAccountId??"",destinationFinancialAccountId:row.destinationFinancialAccountId??"",paymentStatus:row.paymentStatus as "unknown"|"unpaid"|"partial"|"paid"|"not_applicable",counterpartyName:row.counterpartyName??"",notes:row.notes??"",fundingClassification:row.fundingClassification??""}}/></div>;
}
