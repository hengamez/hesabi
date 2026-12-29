import { describe, expect, it } from "vitest";
import { paymentStatusFromSettlements, settlementDirectionFor, settlementInputSchema } from "@/lib/settlement";
import { paymentLinkError } from "@/lib/payment-link";

describe("settlements", () => {
  it("keeps settlement direction separate from recognition type", () => {
    expect(settlementDirectionFor("expense")).toBe("outflow");
    expect(settlementDirectionFor("payable")).toBe("outflow");
    expect(settlementDirectionFor("income")).toBe("inflow");
    expect(settlementDirectionFor("receivable")).toBe("inflow");
    expect(settlementDirectionFor("payment")).toBeNull();
  });

  it("derives unpaid, partial, and paid from positive settlement totals", () => {
    expect(paymentStatusFromSettlements(30_000_000n, 0n)).toBe("unpaid");
    expect(paymentStatusFromSettlements(30_000_000n, 10_000_000n)).toBe("partial");
    expect(paymentStatusFromSettlements(30_000_000n, 30_000_000n)).toBe("paid");
  });

  it("validates settlement metadata without requiring a payment account", () => {
    expect(settlementInputSchema.safeParse({ settlementDate: "۱۴۰۵/۰۳/۱۱", amount: "3000000", unit: "IRT", payerName: "مدیرعامل" }).success).toBe(true);
    expect(settlementInputSchema.safeParse({ settlementDate: "", amount: "3000000", unit: "IRT" }).success).toBe(false);
    expect(settlementInputSchema.safeParse({ settlementDate: "۱۴۰۵/۰۳/۱۱", amount: "0", unit: "IRT" }).success).toBe(false);
  });
});

describe("standalone payment and receipt links", () => {
  const base = { sourceKind: "payment", targetKind: "expense", sourceStatus: "draft", sourceAmountIrr: 4_000n, sourceDate: "2026-06-01", targetAmountIrr: 10_000n, alreadyLinked: false, targetIsClosed: false, targetSettledIrr: 2_000n };
  it("allows a payment to settle an expense and a receipt to settle income", () => {
    expect(paymentLinkError(base)).toBeNull();
    expect(paymentLinkError({ ...base, sourceKind: "receipt", targetKind: "income" })).toBeNull();
  });
  it("rejects wrong direction, duplicate links, closed targets, and overpayment", () => {
    expect(paymentLinkError({ ...base, sourceKind: "payment", targetKind: "income" })).toMatch("هزینه");
    expect(paymentLinkError({ ...base, alreadyLinked: true })).toMatch("قبلاً");
    expect(paymentLinkError({ ...base, targetIsClosed: true })).toMatch("بسته");
    expect(paymentLinkError({ ...base, targetAmountIrr: 5_000n })).toMatch("مانده");
  });
});
