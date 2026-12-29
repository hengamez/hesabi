"use client";
import { useActionState } from "react";
import { createFinancialAccount, renameFinancialAccount, setFinancialAccountActive, type FinancialAccountState } from "@/app/actions";
import { InlineNameEditor } from "@/components/settings/inline-name-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type FinancialAccount = { id: string; kind: string; name: string; bankName: string | null; identifierLastFour: string | null; active: boolean };
export function FinancialAccountManager({ accounts }: { accounts: FinancialAccount[] }) {
  const [state, action, pending] = useActionState<FinancialAccountState, FormData>(createFinancialAccount, {});
  return <div className="space-y-4">
    <form action={action} className="grid gap-2 sm:grid-cols-2">
      <Input name="name" required minLength={2} maxLength={100} placeholder="مثلاً حساب جاری شرکت" className="h-11" />
      <Select name="kind" aria-label="نوع حساب" className="h-11"><option value="bank">حساب بانکی</option><option value="cash">صندوق نقدی</option></Select>
      <Input name="bankName" maxLength={100} placeholder="نام بانک (برای حساب بانکی)" className="h-11" />
      <Input name="identifierLastFour" inputMode="numeric" maxLength={4} placeholder="چهار رقم پایانی (اختیاری)" className="h-11" />
      <div className="sm:col-span-2 flex flex-wrap items-center gap-3"><Button type="submit" size="sm" disabled={pending}>{pending ? "در حال ذخیره…" : "افزودن حساب"}</Button><span className="text-[11px] text-muted-foreground">شماره کامل کارت یا حساب را وارد نکن. مانده تا زمان ثبت اطلاعات تأییدشده تنظیم‌نشده می‌ماند.</span></div>
      {state.error && <p role="alert" className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{state.error}</p>}
    </form>
    {accounts.length ? <div className="grid gap-2 sm:grid-cols-2">{accounts.map((account) => <div key={account.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${account.active ? "bg-white" : "bg-muted/60 text-muted-foreground"}`}>
      <div className="min-w-0 flex-1"><InlineNameEditor name={account.name} label={`نام حساب ${account.name}`} action={renameFinancialAccount.bind(null, account.id)} compact /><p className="px-2 text-[11px] text-muted-foreground">{account.kind === "bank" ? `بانک · ${account.bankName ?? "نام بانک ثبت نشده"}` : "صندوق نقدی"}{account.identifierLastFour ? ` · پایان ${account.identifierLastFour}` : ""} · مانده: تنظیم نشده</p></div>
      <span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${account.active ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{account.active ? "فعال" : "غیرفعال"}</span>
      <form action={setFinancialAccountActive}><input type="hidden" name="id" value={account.id} /><input type="hidden" name="active" value={String(!account.active)} /><button type="submit" className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-muted">{account.active ? "غیرفعال" : "فعال‌کردن"}</button></form>
    </div>)}</div> : <p className="rounded-xl bg-muted/50 px-3 py-3 text-xs text-muted-foreground">حسابی اضافه نشده است. می‌توانی حساب بانکی یا صندوق نقدی شرکت را بسازی؛ افزودن حساب، مانده‌ای ایجاد نمی‌کند.</p>}
  </div>;
}
