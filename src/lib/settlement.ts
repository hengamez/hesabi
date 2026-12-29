import { z } from "zod";
import { normalizeDigits } from "@/lib/transaction";

export const settlementInputSchema = z.object({
  settlementDate: z.string().trim().min(1, "تاریخ پرداخت یا دریافت را وارد کنید."),
  amount: z.string().trim().min(1, "مبلغ تسویه را وارد کنید.").max(32).refine((value) => {
    const normalized = normalizeDigits(value);
    return /^\d+$/.test(normalized) && BigInt(normalized) > 0n;
  }, "مبلغ تسویه باید عدد مثبت باشد."),
  unit: z.enum(["IRR", "IRT"]),
  payerName: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type SettlementDirection = "outflow" | "inflow";
export type SettlementPaymentStatus = "unpaid" | "partial" | "paid";

export function settlementDirectionFor(kind: string): SettlementDirection | null {
  if (["expense", "payable"].includes(kind)) return "outflow";
  if (["income", "receivable", "funding"].includes(kind)) return "inflow";
  return null;
}

export function paymentStatusFromSettlements(totalIrr: bigint, settledIrr: bigint): SettlementPaymentStatus {
  if (settledIrr <= 0n) return "unpaid";
  return settledIrr >= totalIrr ? "paid" : "partial";
}

export function approvalSettlementError(paymentStatus: string, totalIrr: bigint | null, settledIrr: bigint): string | null {
  if (paymentStatus === "paid" && (totalIrr === null || settledIrr !== totalIrr)) {
    return "وضعیت پرداخت کامل است؛ تاریخ و مبلغ پرداخت را در بخش تسویه ثبت کن.";
  }
  if (paymentStatus === "partial" && (totalIrr === null || settledIrr <= 0n || settledIrr >= totalIrr)) {
    return "برای پرداخت بخشی، مبلغ و تاریخ هر پرداخت را در بخش تسویه ثبت کن.";
  }
  if (totalIrr !== null && settledIrr > totalIrr) return "جمع پرداخت‌ها از مبلغ تراکنش بیشتر شده است.";
  return null;
}
