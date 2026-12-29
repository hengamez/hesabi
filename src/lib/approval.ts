import { approvalSettlementError } from "@/lib/settlement";

export type ApprovalCandidate = {
  kind: string;
  description: string;
  recognitionDate: string | null;
  amountIrr: bigint | null;
  categoryId: string | null;
  fundingClassification: string | null;
  allocationKind: string;
  paymentStatus?: string;
  sourceFinancialAccountId?: string | null;
  destinationFinancialAccountId?: string | null;
};

export function getApprovalBlockReason(transaction: ApprovalCandidate, allocations: number[], settledIrr = 0n): string | null {
  if (["payment", "receipt", "refund"].includes(transaction.kind)) {
    return "برای تأیید این نوع، باید تسویه یا تراکنش مرتبط مشخص شود. این بخش هنوز در نسخه محلی آماده نیست؛ پیش‌نویس را نگه دار.";
  }
  if (!transaction.description.trim() || !transaction.recognitionDate || transaction.amountIrr === null) {
    return "برای تأیید، شرح، تاریخ شناسایی و مبلغ را کامل کن.";
  }
  if (["expense", "income", "payable", "receivable"].includes(transaction.kind) && !transaction.categoryId) {
    return "برای تأیید، دسته‌بندی هزینه یا درآمد را انتخاب کن.";
  }
  if (transaction.kind === "funding" && !["loan_payable", "capital_contribution"].includes(transaction.fundingClassification ?? "")) {
    return "تأمین مالی باید صریحاً به‌عنوان وام یا آورده سرمایه‌ای مشخص شود.";
  }
  if (transaction.kind === "transfer" && (!transaction.sourceFinancialAccountId || !transaction.destinationFinancialAccountId)) {
    return "برای ثبت انتقال، حساب مبدأ و مقصد شرکت را انتخاب کن.";
  }
  if (transaction.kind === "transfer" && transaction.sourceFinancialAccountId === transaction.destinationFinancialAccountId) {
    return "حساب مبدأ و مقصد انتقال باید متفاوت باشند.";
  }
  const settlementError = approvalSettlementError(transaction.paymentStatus ?? "unknown", transaction.amountIrr, settledIrr);
  if (settlementError) return settlementError;
  if (transaction.allocationKind === "shared" && allocations.reduce((sum, basisPoints) => sum + basisPoints, 0) !== 10_000) {
    return "جمع تخصیص چند پروژه باید دقیقاً ۱۰۰٪ باشد.";
  }
  return null;
}
