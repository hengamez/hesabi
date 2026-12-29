import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export function formatRial(amount: bigint | string | null | undefined) {
  if (amount == null) return "نامشخص";
  return `${new Intl.NumberFormat("fa-IR").format(BigInt(amount))} ریال`;
}
export function rialFromInput(value: string, unit: "IRR" | "IRT"): bigint {
  const normalized = value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٬,\s]/g, "");
  if (!/^\d+$/.test(normalized)) throw new Error("مبلغ باید عدد صحیح و مثبت باشد.");
  const amount = BigInt(normalized);
  if (amount <= BigInt(0)) throw new Error("مبلغ باید بیشتر از صفر باشد.");
  return unit === "IRT" ? amount * BigInt(10) : amount;
}
