export type PaymentLinkCandidate = {
  sourceKind: string;
  targetKind: string;
  sourceStatus: string;
  sourceAmountIrr: bigint | null;
  sourceDate: string | null;
  targetAmountIrr: bigint | null;
  alreadyLinked: boolean;
  targetIsClosed: boolean;
  targetSettledIrr: bigint;
};

export function paymentLinkError(candidate: PaymentLinkCandidate): string | null {
  if (!(["payment", "receipt"] as string[]).includes(candidate.sourceKind)) return "فقط پرداخت یا دریافت را می‌توان به تراکنش دیگری پیوند داد.";
  if (!(["draft", "needs_info"] as string[]).includes(candidate.sourceStatus)) return "این پرداخت یا دریافت قبلاً پیوند خورده یا از حالت پیش‌نویس خارج شده است.";
  const allowedTargets = candidate.sourceKind === "payment" ? ["expense", "payable"] : ["income", "receivable"];
  if (!allowedTargets.includes(candidate.targetKind)) return candidate.sourceKind === "payment" ? "پرداخت را فقط به هزینه یا بدهی پرداختنی وصل کن." : "دریافت را فقط به درآمد یا طلب دریافتنی وصل کن.";
  if (candidate.alreadyLinked) return "این پرداخت یا دریافت قبلاً به تراکنشی پیوند خورده است.";
  if (candidate.targetIsClosed) return "تراکنش مقصد بسته یا اصلاح‌شده است و تسویهٔ تازه نمی‌پذیرد.";
  if (!candidate.sourceDate || !candidate.sourceAmountIrr || candidate.sourceAmountIrr <= 0n) return "برای پیوند، تاریخ و مبلغ مثبت پرداخت یا دریافت را کامل کن.";
  if (!candidate.targetAmountIrr || candidate.targetAmountIrr <= 0n) return "مبلغ تراکنش مقصد هنوز مشخص نیست.";
  if (candidate.targetSettledIrr + candidate.sourceAmountIrr > candidate.targetAmountIrr) return "مبلغ این پرداخت یا دریافت از ماندهٔ تراکنش مقصد بیشتر است.";
  return null;
}
