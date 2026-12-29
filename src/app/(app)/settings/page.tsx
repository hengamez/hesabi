import { eq } from "drizzle-orm";
import { Building2, FolderKanban, Layers3, Plus, RotateCcw, UserRound, WalletCards, X } from "lucide-react";
import { createCategory, createProject, renameProject, setCategoryActive, setProjectActive, updateCompanyName } from "@/app/actions";
import { CategoryNameEditor } from "@/components/transactions/category-name-editor";
import { InlineNameEditor } from "@/components/settings/inline-name-editor";
import { ContactManager } from "@/components/settings/contact-manager";
import { FinancialAccountManager } from "@/components/settings/financial-account-manager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { InfoTip } from "@/components/ui/info-tip";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";

export default async function SettingsPage() {
  const db = getDb();
  const [company] = await db.select().from(schema.companies).limit(1);
  const projects = company ? await db.select().from(schema.projects).where(eq(schema.projects.companyId, company.id)).orderBy(schema.projects.code) : [];
  const categories = company ? await db.select().from(schema.categories).where(eq(schema.categories.companyId, company.id)).orderBy(schema.categories.sortOrder, schema.categories.nameFa) : [];
  const contacts = company ? await db.select({ id: schema.contacts.id, displayName: schema.contacts.displayName, contactType: schema.contacts.contactType, email: schema.contacts.email, phone: schema.contacts.phone, active: schema.contacts.active }).from(schema.contacts).where(eq(schema.contacts.companyId, company.id)).orderBy(schema.contacts.displayName) : [];
  const financialAccounts = company ? await db.select().from(schema.financialAccounts).where(eq(schema.financialAccounts.companyId, company.id)).orderBy(schema.financialAccounts.createdAt) : [];

  return <div className="mx-auto max-w-[980px] space-y-6">
    <div><h1 className="text-2xl font-extrabold">تنظیمات شرکت</h1><p className="mt-2 text-sm text-muted-foreground">پروژه‌ها و دسته‌بندی‌ها را مدیریت کن. سوابق قبلی با غیرفعال‌کردن یا تغییر نام پاک نمی‌شوند.</p></div>
    <div className="grid gap-5 md:grid-cols-2">
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" />نام شرکت</CardTitle><CardDescription>این نام در سربرگ و صفحه‌های برنامه دیده می‌شود.</CardDescription></CardHeader><CardContent><InlineNameEditor name={company?.displayName ?? "YouX Studio"} label="نام نمایشی شرکت" action={updateCompanyName} /><div className="mt-2 text-xs text-muted-foreground">واحد پایه: ریال · تقویم نمایشی: شمسی</div></CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><FolderKanban className="h-5 w-5 text-primary" />افزودن پروژه</CardTitle><CardDescription>برای جدا دیدن هزینه یا درآمد یک کار مشخص؛ مثلاً یک محصول، مشتری یا کمپین.</CardDescription></CardHeader><CardContent><form action={createProject} className="flex gap-2"><Input name="name" required minLength={2} maxLength={80} placeholder="مثلاً کمپین یا محصول تازه" className="h-11 min-w-0 flex-1" /><Button size="sm"><Plus className="h-4 w-4" />افزودن</Button></form></CardContent></Card>
    </div>
    {env.APP_ENV === "demo" && env.DATABASE_PROVIDER === "local" && env.STORAGE_PROVIDER === "local" && <Card className="border-blue-100 bg-blue-50/40"><CardHeader><CardTitle>محیط دمو</CardTitle><CardDescription>داده‌های این محیط در پایگاه و پوشهٔ اسناد جدا از توسعه نگهداری می‌شوند.</CardDescription></CardHeader><CardContent><p className="text-[11px] leading-5 text-muted-foreground">برای بازسازی کامل دمو اجرا کن: `pnpm db:seed:demo`. هیچ داده‌ای به محیط توسعه یا تولید منتقل نمی‌شود.</p></CardContent></Card>}
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" />طرف‌حساب‌ها</CardTitle><CardDescription>مشتری، فروشنده، مدیرعامل و شریک را نگه دار. غیرفعال‌سازی، پیوندهای تاریخی را پاک نمی‌کند.</CardDescription></CardHeader><CardContent><ContactManager contacts={contacts} /></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><WalletCards className="h-5 w-5 text-primary" />حساب‌های نقد و بانک</CardTitle><CardDescription>حساب‌هایی را که پول شرکت در آن‌ها جابه‌جا می‌شود تعریف کن. این فهرست مانده یا سند حسابداری نمی‌سازد.</CardDescription></CardHeader><CardContent><FinancialAccountManager accounts={financialAccounts} /></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-1"><FolderKanban className="ml-1 h-5 w-5 text-primary" />پروژه‌ها و محل تخصیص هزینه<InfoTip label="راهنمای پروژه‌ها">پروژه یعنی یک کار مشخص مثل پیدا یا تاکتیک. هزینهٔ مخصوص یک کار را به همان پروژه وصل کن، هزینهٔ مشترک را تقسیم کن و هزینه‌هایی مثل اجاره دفتر را عمومی بگذار. اگر مطمئن نیستی، تخصیص را نامشخص نگه دار.</InfoTip></CardTitle><CardDescription>نام پروژه‌ها را تغییر بده، مورد تازه اضافه کن یا پروژه‌ای را از انتخاب‌های جدید کنار بگذار.</CardDescription></CardHeader><CardContent><div className="grid gap-2 sm:grid-cols-2">{projects.map((p) => <div key={p.id} className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-2 py-2 text-sm ${p.active ? "border-border/70 bg-white" : "border-border/50 bg-muted/70 text-muted-foreground"}`}><div className="flex min-w-0 flex-1 items-center"><InlineNameEditor name={p.nameFa} label={`نام پروژه ${p.nameFa}`} action={renameProject.bind(null, p.id)} compact />{p.isGeneral && <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">عمومی</span>}</div><div className="flex shrink-0 items-center gap-2"><span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${p.active ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{p.active ? "فعال" : "غیرفعال"}</span>{!p.isGeneral && <form action={setProjectActive}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(!p.active)} /><button type="submit" title={p.active ? "غیرفعال کردن پروژه" : "فعال کردن پروژه"} aria-label={p.active ? `غیرفعال کردن ${p.nameFa}` : `فعال کردن ${p.nameFa}`} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{p.active ? <X className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}</button></form>}</div></div>)}</div></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-1"><Layers3 className="ml-1 h-5 w-5 text-primary" />دسته‌بندی‌های تراکنش<InfoTip label="راهنمای دسته‌بندی">دسته می‌گوید موضوع هزینه یا درآمد چیست؛ مثل میزبانی، اجاره یا خدمات. نام همهٔ دسته‌ها قابل ویرایش است. غیرفعال‌کردن، دسته را از ثبت‌های تازه پنهان می‌کند و سوابق قبلی را نگه می‌دارد.</InfoTip></CardTitle><CardDescription>دسته‌ها را اضافه یا تغییرنام بده و نوع هزینه یا درآمد را مشخص کن.</CardDescription></CardHeader><CardContent>
      <form action={createCategory} className="mb-5 flex flex-col gap-2 sm:flex-row"><Input name="name" required minLength={2} maxLength={80} placeholder="نام دسته‌بندی" className="h-11 min-w-0 flex-1" /><Select name="kind" aria-label="این دسته برای هزینه است یا درآمد؟" className="h-11 min-w-[140px] sm:w-auto"><option value="expense">هزینه شرکت</option><option value="income">درآمد شرکت</option></Select><Button size="sm"><Plus className="h-4 w-4" />افزودن دسته</Button></form>
      <div className="grid gap-2 sm:grid-cols-2">{categories.map((c) => <div key={c.id} className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2 ${c.active ? "border-border/70 bg-white" : "border-border/50 bg-muted/70"}`}>
        <CategoryNameEditor id={c.id} name={c.nameFa} />
        <div className="flex shrink-0 items-center gap-1.5">
          <span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${c.kind === "expense" ? "bg-amber-50 text-amber-800" : "bg-violet-50 text-violet-700"}`}>{c.kind === "expense" ? "هزینه" : "درآمد"}</span>
          <span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${c.active ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{c.active ? "فعال" : "غیرفعال"}</span>
          <form action={setCategoryActive}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.active)} /><button type="submit" title={c.active ? "غیرفعال کردن دسته" : "فعال کردن دسته"} aria-label={c.active ? `غیرفعال کردن ${c.nameFa}` : `فعال کردن ${c.nameFa}`} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{c.active ? <X className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}</button></form>
        </div>
      </div>)}</div>
    </CardContent></Card>
  </div>;
}
