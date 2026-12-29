import { describe, expect, it } from "vitest";
import { getApprovalBlockReason, type ApprovalCandidate } from "@/lib/approval";

const validExpense: ApprovalCandidate = { kind: "expense", description: "هزینه نمونه", recognitionDate: "2026-05-31", amountIrr: 30_000_000n, categoryId: "category-id", fundingClassification: null, allocationKind: "unknown" };

describe("draft approval checks", () => {
  it("allows a complete expense with unknown project allocation", () => {
    expect(getApprovalBlockReason(validExpense, [])).toBeNull();
  });
  it("requires date, amount, and category before approval", () => {
    expect(getApprovalBlockReason({ ...validExpense, recognitionDate: null }, [])).toMatch("تاریخ شناسایی");
    expect(getApprovalBlockReason({ ...validExpense, amountIrr: null }, [])).toMatch("مبلغ");
    expect(getApprovalBlockReason({ ...validExpense, categoryId: null }, [])).toMatch("دسته‌بندی");
  });
  it("keeps unlinked settlement and refund types as drafts", () => {
    expect(getApprovalBlockReason({ ...validExpense, kind: "payment" }, [])).toMatch("تراکنش مرتبط");
    expect(getApprovalBlockReason({ ...validExpense, kind: "refund" }, [])).toMatch("تراکنش مرتبط");
  });
  it("allows a transfer only when it has two distinct company accounts", () => {
    const transfer = { ...validExpense, kind: "transfer", categoryId: null, paymentStatus: "not_applicable" };
    expect(getApprovalBlockReason(transfer, [])).toMatch("حساب مبدأ و مقصد");
    expect(getApprovalBlockReason({ ...transfer, sourceFinancialAccountId: "source", destinationFinancialAccountId: "source" }, [])).toMatch("متفاوت");
    expect(getApprovalBlockReason({ ...transfer, sourceFinancialAccountId: "source", destinationFinancialAccountId: "destination" }, [])).toBeNull();
  });
  it("requires explicit founder funding classification", () => {
    expect(getApprovalBlockReason({ ...validExpense, kind: "funding", fundingClassification: null }, [])).toMatch("وام یا آورده");
    expect(getApprovalBlockReason({ ...validExpense, kind: "funding", fundingClassification: "loan_payable" }, [])).toBeNull();
  });
  it("requires shared allocations to total exactly 100 percent", () => {
    expect(getApprovalBlockReason({ ...validExpense, allocationKind: "shared" }, [5_000, 4_999])).toMatch("۱۰۰٪");
    expect(getApprovalBlockReason({ ...validExpense, allocationKind: "shared" }, [5_000, 5_000])).toBeNull();
  });
  it("requires settlement records when a draft is marked paid or partially paid", () => {
    expect(getApprovalBlockReason({ ...validExpense, paymentStatus: "paid" }, [])).toMatch("تاریخ و مبلغ پرداخت");
    expect(getApprovalBlockReason({ ...validExpense, paymentStatus: "paid" }, [], 30_000_000n)).toBeNull();
    expect(getApprovalBlockReason({ ...validExpense, paymentStatus: "partial" }, [], 0n)).toMatch("پرداخت بخشی");
    expect(getApprovalBlockReason({ ...validExpense, paymentStatus: "partial" }, [], 10_000_000n)).toBeNull();
    expect(getApprovalBlockReason({ ...validExpense, paymentStatus: "partial" }, [], 30_000_000n)).toMatch("پرداخت بخشی");
  });
});
