"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { addSettlement, type ApprovalActionState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { JalaliDatePicker } from "@/components/ui/jalali-date-picker";
import { InfoTip } from "@/components/ui/info-tip";
import { MoneyInput } from "@/components/ui/money-input";

type SettlementView = { id: string; settlementDate: string; amountIrr: string; direction: string; notes: string | null; sourceTransactionId: string | null };
function dateFa(value: string) { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)); }
function rials(value: bigint | null) { return value === null ? "مبلغ نامشخص" : `${new Intl.NumberFormat("fa-IR").format(value)} ریال`; }

export function SettlementManager({ transactionId, kind, totalIrr, paymentStatus, settlements }: { transactionId: string; kind: string; totalIrr: string | null; paymentStatus: string; settlements: SettlementView[] }) {
  const action = addSettlement.bind(null, transactionId);
  const [state, formAction, pending] = useActionState<ApprovalActionState, FormData>(action, {});
  const total = totalIrr === null ? null : BigInt(totalIrr);
  const settled = settlements.reduce((sum, item) => sum + BigInt(item.amountIrr), 0n);
  const remaining = total === null ? null : total - settled;
  const inbound = ["income", "receivable", "funding"].includes(kind);
  const movement = inbound ? "دریافت" : "پرداخت";

  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-1"><ReceiptText className="ml-1 h-4 w-4 text-primary" />پرداخت‌ها و دریافت‌ها <InfoTip label="راهنمای پرداخت و دریافت">تاریخ و مبلغ هر پرداخت یا دریافت جدا از تاریخ ثبت هزینه یا درآمد نگهداری می‌شود. ثبت تسویه به‌تنهایی سند حسابداری ایجاد نمی‌کند.</InfoTip></CardTitle><CardDescription>پرداخت‌ها و دریافت‌های واقعی را با تاریخ جداگانه ثبت کن.</CardDescription></CardHeader>
    <CardContent className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3"><div className="rounded-xl bg-muted/50 px-3 py-2.5"><div className="text-[11px] text-muted-foreground">مبلغ تراکنش</div><div className="mt-1 text-sm font-bold">{rials(total)}</div></div><div className="rounded-xl bg-muted/50 px-3 py-2.5"><div className="text-[11px] text-muted-foreground">جمع {movement}‌ها</div><div className="mt-1 text-sm font-bold">{rials(settled)}</div></div><div className="rounded-xl bg-muted/50 px-3 py-2.5"><div className="text-[11px] text-muted-foreground">وضعیت</div><div className="mt-1 text-sm font-bold">{paymentStatus === "paid" ? "پرداخت/دریافت کامل" : paymentStatus === "partial" ? "بخشی تسویه شده" : paymentStatus === "unpaid" ? "هنوز تسویه نشده" : "نامشخص"}</div></div></div>
      {settlements.length > 0 && <div className="space-y-2">{settlements.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2.5 text-xs"><div><span className="font-semibold">{item.direction === "inflow" ? "دریافت" : "پرداخت"}</span><span className="mr-2 text-muted-foreground">{dateFa(item.settlementDate)}</span>{item.sourceTransactionId && <div className="mt-1"><Link href={`/transactions/${item.sourceTransactionId}`} className="text-primary underline underline-offset-2">مشاهدهٔ تراکنش پرداخت/دریافت</Link></div>}{item.notes && !item.sourceTransactionId && <div className="mt-1 text-[11px] leading-5 text-muted-foreground">{item.notes}</div>}</div><span className="font-bold">{rials(BigInt(item.amountIrr))}</span></div>)}</div>}
      {total === null ? <p className="rounded-xl border border-dashed border-border px-3 py-3 text-xs leading-6 text-muted-foreground">برای ثبت تسویه، ابتدا مبلغ اصلی تراکنش را تکمیل کن.</p> : remaining !== null && remaining <= 0n ? <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">کل مبلغ این تراکنش تسویه شده است.</p> : <form action={formAction} className="space-y-3 rounded-xl border border-border/70 p-3">
        <div className="flex items-center gap-1 text-xs font-semibold">ثبت {movement} تازه</div>
        <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="settlementDate">تاریخ {movement}</Label><JalaliDatePicker id="settlementDate" name="settlementDate" /></div><div><Label htmlFor="settlementAmount">مبلغ {movement}</Label><div className="flex gap-2"><MoneyInput id="settlementAmount" name="amount" required placeholder="مبلغ این نوبت"/><Select name="unit" aria-label="واحد مبلغ تسویه" className="w-28 shrink-0"><option value="IRR">ریال</option><option value="IRT">تومان</option></Select></div></div></div>
        <div><Label htmlFor="payerName">پرداخت‌کننده / دریافت‌کننده <span className="font-normal text-muted-foreground">(اختیاری)</span></Label><Input id="payerName" name="payerName" placeholder="مثلاً مدیرعامل، شریک یا حساب شرکت" maxLength={200}/></div>
        <div><Label htmlFor="settlementNotes">یادداشت <span className="font-normal text-muted-foreground">(اختیاری)</span></Label><Textarea id="settlementNotes" name="notes" placeholder="شناسه رسید یا توضیح تکمیلی" maxLength={1000} className="min-h-16"/></div>
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-muted-foreground">مانده پس از ثبت: {rials(remaining)}</p><Button type="submit" size="sm" disabled={pending}>{pending ? "در حال ذخیره…" : `ثبت ${movement}`}</Button></div>
        {state.error && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{state.error}</p>}
      </form>}
    </CardContent>
  </Card>;
}
