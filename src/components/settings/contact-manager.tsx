"use client";

import { useActionState } from "react";
import { RotateCcw, UserRound, UserRoundPlus, X } from "lucide-react";
import { createContact, setContactActive, type ContactActionState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Contact = { id: string; displayName: string; contactType: string; email: string | null; phone: string | null; active: boolean };
const typeLabels: Record<string, string> = { founder: "مدیرعامل", partner: "شریک", supplier: "فروشنده / تأمین‌کننده", customer: "مشتری", other: "سایر" };

export function ContactManager({ contacts }: { contacts: Contact[] }) {
  const [state, formAction, pending] = useActionState<ContactActionState, FormData>(createContact, {});
  return <div className="space-y-4">
    <form action={formAction} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <Input name="displayName" required minLength={2} maxLength={160} placeholder="نام شخص یا شرکت" className="lg:col-span-2" />
      <Select name="contactType" aria-label="نوع طرف‌حساب"><option value="supplier">فروشنده / تأمین‌کننده</option><option value="customer">مشتری</option><option value="founder">مدیرعامل</option><option value="partner">شریک</option><option value="other">سایر</option></Select>
      <Input name="phone" maxLength={80} placeholder="تلفن (اختیاری)" />
      <Button type="submit" disabled={pending}><UserRoundPlus className="h-4 w-4" />{pending ? "در حال ذخیره…" : "افزودن طرف‌حساب"}</Button>
      <Input name="email" type="email" maxLength={200} placeholder="ایمیل (اختیاری)" className="sm:col-span-2 lg:col-span-5" />
    </form>
    {state.error && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{state.error}</p>}
    {state.saved && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">طرف‌حساب اضافه شد.</p>}
    {contacts.length ? <div className="grid gap-2 sm:grid-cols-2">{contacts.map((contact) => <div key={contact.id} className={`flex min-w-0 items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${contact.active ? "border-border/70 bg-white" : "border-border/50 bg-muted/70 text-muted-foreground"}`}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><UserRound className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{contact.displayName}</div><div className="mt-0.5 truncate text-[11px] text-muted-foreground">{typeLabels[contact.contactType] ?? contact.contactType}{contact.phone ? ` · ${contact.phone}` : ""}{contact.email ? ` · ${contact.email}` : ""}</div></div><span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${contact.active ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{contact.active ? "فعال" : "غیرفعال"}</span><form action={setContactActive}><input type="hidden" name="id" value={contact.id} /><input type="hidden" name="active" value={String(!contact.active)} /><button type="submit" title={contact.active ? "غیرفعال کردن طرف‌حساب" : "فعال کردن طرف‌حساب"} aria-label={contact.active ? `غیرفعال کردن ${contact.displayName}` : `فعال کردن ${contact.displayName}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{contact.active ? <X className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}</button></form></div>)}</div> : <p className="rounded-xl border border-dashed border-border p-4 text-xs leading-6 text-muted-foreground">طرف‌حسابی هنوز اضافه نشده. می‌توانی مشتری، فروشنده، شریک یا مدیرعامل را ثبت کنی.</p>}
  </div>;
}
