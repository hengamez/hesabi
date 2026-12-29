"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Link2 } from "lucide-react";
import { linkPaymentReceiptDraft, type ApprovalActionState } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { formatRial } from "@/lib/utils";

type Candidate = { id: string; description: string; kind: string; amountIrr: bigint | null };
const targetKindLabels: Record<string, string> = { expense: "هزینه", payable: "بدهی پرداختنی", income: "درآمد", receivable: "طلب دریافتنی" };

export function PaymentReceiptLink({ id, kind, relatedTransactionId, candidates }: { id: string; kind: string; relatedTransactionId: string | null; candidates: Candidate[] }) {
  const [state, formAction, pending] = useActionState<ApprovalActionState, FormData>(linkPaymentReceiptDraft.bind(null, id), {});
  const label = kind === "payment" ? "پرداخت" : "دریافت";
  const related = candidates.find((candidate) => candidate.id === relatedTransactionId);

  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Link2 className="h-4 w-4 text-primary" />پیوند {label} به تراکنش</CardTitle><CardDescription>با این کار، این مبلغ به‌عنوان تسویهٔ تراکنش اصلی ثبت می‌شود و هزینه یا درآمد جدیدی نمی‌سازد.</CardDescription></CardHeader>
    <CardContent>
      {relatedTransactionId ? <p className="rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-900">این {label} به <Link className="font-bold underline underline-offset-2" href={`/transactions/${relatedTransactionId}`}>{related?.description ?? "تراکنش مرتبط"}</Link> پیوند خورده است. وضعیت: <Badge tone="blue">تأیید شده</Badge></p>
        : candidates.length === 0 ? <p className="rounded-xl border border-dashed border-border px-3 py-3 text-xs leading-6 text-muted-foreground">تراکنش مقصد سازگار با مبلغ مشخص پیدا نشد. ابتدا هزینه، بدهی، درآمد یا طلب مربوط را ثبت کن.</p>
          : <form action={formAction} className="space-y-3"><label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">تراکنش اصلی<Select name="targetTransactionId" required defaultValue="" aria-label="انتخاب تراکنش اصلی"><option value="" disabled>یک مورد را انتخاب کن</option>{candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{targetKindLabels[candidate.kind] ?? candidate.kind} · {candidate.description} · {formatRial(candidate.amountIrr)}</option>)}</Select></label><p className="text-[11px] leading-5 text-muted-foreground">تاریخ این {label} از تاریخ تراکنش گرفته می‌شود. پیوند فقط یک‌بار ثبت می‌شود و مبلغ نباید از مانده بیشتر باشد.</p><div className="flex items-center gap-3"> <Button type="submit" size="sm" disabled={pending}>{pending ? "در حال پیوند…" : `پیوند و تأیید ${label}`}</Button>{state.error && <p role="alert" className="text-xs text-amber-800">{state.error}</p>}</div></form>}
    </CardContent>
  </Card>;
}
