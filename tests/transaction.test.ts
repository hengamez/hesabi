import { describe, expect, it } from "vitest";
import { amountToRials, normalizeDigits, transactionDraftSchema } from "../src/lib/transaction";
import { jalaliInputToIso } from "../src/lib/jalali";
import { integerToPersianWords, rialsToTomanWords, tomansToRialWords } from "../src/lib/persian-number-words";

describe("integer Rial conversion", () => {
  it("converts whole Tomans to integer Rials", () => expect(amountToRials("۳٬۰۰۰٬۰۰۰", "IRT")).toBe(BigInt(30000000)));
  it("keeps Rial input exact", () => expect(amountToRials("8500", "IRR")).toBe(BigInt(8500)));
  it("rejects fractions and zero", () => { expect(() => amountToRials("2.5", "IRT")).toThrow(); expect(() => amountToRials("0", "IRR")).toThrow(); });
  it("normalizes Persian digits without floating point", () => expect(normalizeDigits("۱۲٬۳۴۵")).toBe("12345"));
  it("accepts a grouped 24-digit amount without losing exact Rial conversion", () => expect(amountToRials("۱۲۳٬۴۵۶٬۷۸۹٬۰۱۲٬۳۴۵٬۶۷۸٬۹۰۱٬۲۳۴", "IRR")).toBe(123456789012345678901234n));
});

describe("Persian amount words", () => {
  it("spells the Toman equivalent from Rial input without repeating the unit", () => {
    expect(rialsToTomanWords(30000000n)).toBe("سه میلیون");
    expect(rialsToTomanWords(31n)).toBe("سه و یک ریال باقیمانده");
  });
  it("spells the Rial equivalent from Toman input", () => {
    expect(tomansToRialWords(3000000n)).toBe("سی میلیون");
  });
  it("handles zero and composite number groups", () => {
    expect(integerToPersianWords(0n)).toBe("صفر");
    expect(integerToPersianWords(1234n)).toBe("یک هزار و دویست و سی و چهار");
  });
});

describe("Persian calendar conversion", () => {
  it("converts a valid Jalali date to a stable Gregorian date", () => expect(jalaliInputToIso("۱۴۰۵/۰۱/۰۱")).toBe("2026-03-21"));
  it("rejects invalid Jalali days", () => expect(jalaliInputToIso("۱۴۰۵/۱۲/۳۰")).toBeNull());
});

describe("draft validation", () => {
  it("allows incomplete drafts while requiring a useful description", () => {
    expect(transactionDraftSchema.safeParse({ kind:"expense", recognitionDate:"", amount:"", unit:"IRT", description:"سرور", categoryId:"", projectId:"", paymentStatus:"unknown" }).success).toBe(true);
    expect(transactionDraftSchema.safeParse({ kind:"expense", recognitionDate:"", amount:"", unit:"IRT", description:" ", categoryId:"", projectId:"", paymentStatus:"unknown" }).success).toBe(false);
  });
  it("allows incomplete transfer drafts but rejects selecting the same source and destination", () => {
    const source = "00000000-0000-4000-8000-000000000001";
    const base = { kind: "transfer", recognitionDate: "", amount: "", unit: "IRR", description: "انتقال وجه", paymentStatus: "not_applicable" };
    expect(transactionDraftSchema.safeParse(base).success).toBe(true);
    expect(transactionDraftSchema.safeParse({ ...base, sourceFinancialAccountId: source, destinationFinancialAccountId: source }).success).toBe(false);
    expect(transactionDraftSchema.safeParse({ ...base, sourceFinancialAccountId: source, destinationFinancialAccountId: "00000000-0000-4000-8000-000000000002" }).success).toBe(true);
  });
});


describe("document validation", () => {
  it("accepts supported content signatures only when MIME matches", async () => {
    const { detectMime } = await import("../src/lib/document-validation");
    expect(detectMime(new Uint8Array([0x25,0x50,0x44,0x46,0x2d]), "application/pdf")).toBe("application/pdf");
    expect(detectMime(new Uint8Array([0x25,0x50,0x44,0x46,0x2d]), "image/png")).toBeNull();
    expect(detectMime(new Uint8Array([0xff,0xd8,0xff]), "image/jpeg")).toBe("image/jpeg");
  });
});

describe("project allocation drafts", () => {
  it("keeps shared allocations as basis points and identifies invalid duplicates", () => {
    const base = { kind:"expense", recognitionDate:"", amount:"", unit:"IRT", description:"هزینه مشترک", categoryId:"", paymentStatus:"unknown", counterpartyName:"", notes:"", fundingClassification:"" };
    const id1="00000000-0000-4000-8000-000000000001", id2="00000000-0000-4000-8000-000000000002";
    expect(transactionDraftSchema.safeParse({...base,allocationMode:"shared",allocations:[{projectId:id1,basisPoints:6000},{projectId:id2,basisPoints:4000}]}).success).toBe(true);
    expect(transactionDraftSchema.safeParse({...base,allocationMode:"shared",allocations:[{projectId:id1,basisPoints:5000},{projectId:id1,basisPoints:5000}]}).success).toBe(false);
  });
});
