import { eq, inArray } from "drizzle-orm";
import { BarChart3, CircleDollarSign, FileBarChart2, Info, TrendingDown, TrendingUp } from "lucide-react";
import { getTransactionRows } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/info-tip";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { formatRial } from "@/lib/utils";

type TotalRow = { name: string; amount: bigint };
function total(rows: { amountIrr: bigint | null }[]) { return rows.reduce((sum, row) => sum + (row.amountIrr ?? 0n), 0n); }
function Bars({ rows, empty }: { rows: TotalRow[]; empty: string }) {
  const max = rows.reduce((value, row) => row.amount > value ? row.amount : value, 0n);
  if (!rows.length) return <div className="rounded-xl border border-dashed border-border px-4 py-7 text-center text-xs text-muted-foreground">{empty}</div>;
  return <div className="space-y-4">{rows.map((row) => <div key={row.name}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="font-semibold">{row.name}</span><span className="shrink-0 text-muted-foreground">{formatRial(row.amount)}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${max ? Math.max(4, Number(row.amount * 100n / max)) : 0}%` }} /></div></div>)}</div>;
}

export default async function ReportsPage() {
  const rows = await getTransactionRows();
  const samples = rows.filter(({ transaction }) => transaction.source === "sample");
  const businessSamples = samples.filter(({ transaction }) => ["expense", "income"].includes(transaction.kind) && transaction.amountIrr !== null);
  const expenses = businessSamples.filter(({ transaction }) => transaction.kind === "expense");
  const incomes = businessSamples.filter(({ transaction }) => transaction.kind === "income");
  const sampleIds = samples.map(({ transaction }) => transaction.id);
  const db = getDb();
  const allocationRows = sampleIds.length ? await db.select({ transactionId: schema.transactionAllocations.transactionId, name: schema.projects.nameFa, basisPoints: schema.transactionAllocations.basisPoints }).from(schema.transactionAllocations).innerJoin(schema.projects, eq(schema.transactionAllocations.projectId, schema.projects.id)).where(inArray(schema.transactionAllocations.transactionId, sampleIds)) : [];

  const categories = new Map<string, bigint>();
  for (const row of expenses) if (row.category && row.transaction.amountIrr !== null) categories.set(row.category, (categories.get(row.category) ?? 0n) + row.transaction.amountIrr);
  const categoryTotals = [...categories].map(([name, amount]) => ({ name, amount })).sort((a, b) => a.amount > b.amount ? -1 : 1);
  const sampleTransactions = new Map(samples.map(({ transaction }) => [transaction.id, transaction]));
  const projects = new Map<string, bigint>();
  for (const allocation of allocationRows) {
    const transaction = sampleTransactions.get(allocation.transactionId);
    if (transaction?.kind !== "expense" || transaction.amountIrr === null) continue;
    const allocated = transaction.amountIrr * BigInt(allocation.basisPoints) / 10_000n;
    projects.set(allocation.name, (projects.get(allocation.name) ?? 0n) + allocated);
  }
  const projectTotals = [...projects].map(([name, amount]) => ({ name, amount })).sort((a, b) => a.amount > b.amount ? -1 : 1);
  const monthly = new Map<string, { expense: bigint; income: bigint }>();
  for (const { transaction } of businessSamples) {
    if (!transaction.recognitionDate || transaction.amountIrr === null) continue;
    const key = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${transaction.recognitionDate}T12:00:00Z`));
    const current = monthly.get(key) ?? { expense: 0n, income: 0n };
    if (transaction.kind === "expense") current.expense += transaction.amountIrr;
    else current.income += transaction.amountIrr;
    monthly.set(key, current);
  }

  return <div className="mx-auto max-w-[1080px] space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="flex items-center gap-1"><h1 className="text-2xl font-extrabold">گزارش‌ها</h1><InfoTip label="درباره گزارش‌ها">این گزارش فقط داده‌های محیط دمو را جمع می‌کند و ماندهٔ بانکی یا دفتر حسابداری واقعی نیست.</InfoTip></div><p className="mt-2 text-sm text-muted-foreground">نمای هزینه‌ها و درآمدها بر اساس دسته و پروژه</p></div><div className="flex items-center gap-2">{env.APP_ENV === "demo" && <Badge tone="muted">محیط دمو</Badge>}</div></div>
    {samples.length === 0 ? <Card><CardHeader><CardTitle>گزارش دمو هنوز آماده نیست</CardTitle><CardDescription>این گزارش در محیط دمو خالی است. برای ساخت مجموعهٔ دمو، دستور `pnpm db:seed:demo` را اجرا کن.</CardDescription></CardHeader><CardContent><div className="text-sm text-muted-foreground">برای بازسازی محیط دمو اجرا کن: `pnpm db:seed:demo`.</div></CardContent></Card> : <>
      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs leading-6 text-blue-900"><div className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" /><div><span className="font-semibold">این یک گزارش نمایشی است.</span> مجموع‌ها از داده‌های این محیط محاسبه شده‌اند و نتیجهٔ مالی واقعی شرکت نیستند.</div></div></div>
      <div className="grid gap-4 sm:grid-cols-2"><Card><CardContent className="flex items-center justify-between p-5"><div><div className="text-xs font-semibold text-muted-foreground">هزینهٔ دمو</div><div className="mt-3 text-xl font-extrabold">{formatRial(total(expenses.map(({ transaction }) => transaction)))}</div></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-700"><TrendingDown className="h-5 w-5" /></span></CardContent></Card><Card><CardContent className="flex items-center justify-between p-5"><div><div className="text-xs font-semibold text-muted-foreground">درآمد دمو</div><div className="mt-3 text-xl font-extrabold">{formatRial(total(incomes.map(({ transaction }) => transaction)))}</div></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><TrendingUp className="h-5 w-5" /></span></CardContent></Card></div>
      <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" />هزینه بر اساس دسته</CardTitle><CardDescription>جمع هزینه‌ها در هر دسته</CardDescription></CardHeader><CardContent><Bars rows={categoryTotals} empty="هزینهٔ دسته‌بندی‌شده‌ای نداریم." /></CardContent></Card><Card><CardHeader><CardTitle className="flex items-center gap-2"><FileBarChart2 className="h-4 w-4 text-primary" />هزینه بر اساس پروژه</CardTitle><CardDescription>فقط سهم‌هایی که به پروژهٔ مشخص وصل شده‌اند</CardDescription></CardHeader><CardContent><Bars rows={projectTotals} empty="تراکنشی با تخصیص مشخص به پروژه نداریم." /></CardContent></Card></div>
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-primary" />خلاصهٔ ماهانه</CardTitle><CardDescription>ماه شناسایی هزینه و درآمد، با حفظ تفاوت آن‌ها از پرداخت و دریافت</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full min-w-[460px] text-right text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="pb-3 font-semibold">ماه</th><th className="pb-3 font-semibold">هزینه</th><th className="pb-3 font-semibold">درآمد</th></tr></thead><tbody>{[...monthly].map(([month, values]) => <tr key={month} className="border-b border-border/70 last:border-0"><td className="py-3 font-semibold">{month}</td><td className="py-3 text-amber-800">{formatRial(values.expense)}</td><td className="py-3 text-violet-700">{formatRial(values.income)}</td></tr>)}</tbody></table></div></CardContent></Card>
    </>}
  </div>;
}
