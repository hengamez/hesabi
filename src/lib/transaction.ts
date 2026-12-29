import { z } from "zod";

// Up to 24 numeric digits plus grouping separators inserted by the Persian money input.
const digitString = z.string().trim().max(32).optional().or(z.literal(""));
export const transactionDraftSchema = z.object({
  kind: z.enum(["expense", "income", "payment", "receipt", "transfer", "funding", "refund", "payable", "receivable"]),
  recognitionDate: z.string().optional(),
  amount: digitString,
  unit: z.enum(["IRR", "IRT"]),
  description: z.string().trim().min(2, "شرح کوتاه را وارد کنید.").max(500),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  contactId: z.string().uuid().optional().or(z.literal("")),
  sourceFinancialAccountId: z.string().uuid().optional().or(z.literal("")),
  destinationFinancialAccountId: z.string().uuid().optional().or(z.literal("")),
  allocationMode: z.enum(["unknown", "company", "single", "shared"]).default("unknown"),
  allocations: z.array(z.object({ projectId: z.string().uuid(), basisPoints: z.number().int().min(0).max(10000) })).max(3).default([]),
  paymentStatus: z.enum(["unknown", "unpaid", "partial", "paid", "not_applicable"]),
  counterpartyName: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  fundingClassification: z.enum(["loan_payable", "capital_contribution", ""]).optional(),
}).superRefine((value, ctx) => {
  if (["expense", "income", "payable", "receivable"].includes(value.kind) && value.categoryId === undefined) {
    ctx.addIssue({ code: "custom", path: ["categoryId"], message: "دسته‌بندی را انتخاب کنید." });
  }
  if (value.allocationMode === "shared" && new Set(value.allocations.map((row) => row.projectId)).size !== value.allocations.length) {
    ctx.addIssue({ code: "custom", path: ["allocations"], message: "هر پروژه را فقط یک‌بار انتخاب کنید." });
  }
  if (value.kind === "funding" && !value.fundingClassification) {
    ctx.addIssue({ code: "custom", path: ["fundingClassification"], message: "نوع تأمین مالی را مشخص کنید." });
  }
  if (value.kind === "transfer" && value.sourceFinancialAccountId && value.sourceFinancialAccountId === value.destinationFinancialAccountId) {
    ctx.addIssue({ code: "custom", path: ["destinationFinancialAccountId"], message: "حساب مبدأ و مقصد باید متفاوت باشند." });
  }
  if (value.kind !== "transfer" && (value.sourceFinancialAccountId || value.destinationFinancialAccountId)) {
    ctx.addIssue({ code: "custom", path: ["sourceFinancialAccountId"], message: "حساب‌های مبدأ و مقصد فقط برای انتقال بین حساب‌های شرکت هستند." });
  }
  if (["expense", "income", "payable", "receivable"].includes(value.kind) && value.paymentStatus === "not_applicable") {
    ctx.addIssue({ code: "custom", path: ["paymentStatus"], message: "وضعیت پرداخت را مشخص کنید یا نامشخص بگذارید." });
  }
});
export type TransactionDraftInput = z.infer<typeof transactionDraftSchema>;

export function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٬,\s]/g, "");
}
export function amountToRials(value: string, unit: "IRR" | "IRT"): bigint {
  const normalized = normalizeDigits(value);
  if (!/^\d+$/.test(normalized)) throw new Error("مبلغ باید عدد صحیح و مثبت باشد.");
  const amount = BigInt(normalized);
  if (amount < BigInt(1)) throw new Error("مبلغ باید بیشتر از صفر باشد.");
  return unit === "IRT" ? amount * BigInt(10) : amount;
}
