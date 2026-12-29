import { and, eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { paymentLinkError } from "@/lib/payment-link";
import { paymentStatusFromSettlements, settlementDirectionFor } from "@/lib/settlement";

type SettlementDb = Pick<Database, "transaction">;

export async function recordSettlement(db: SettlementDb, input: {
  transactionId: string;
  actorId: string;
  settlementDate: string;
  amountIrr: bigint;
  payerName?: string;
  notes?: string;
}) {
  return db.transaction(async (tx) => {
    const [transaction] = await tx.select().from(schema.transactions).where(eq(schema.transactions.id, input.transactionId)).limit(1).for("update");
    if (!transaction) return { error: "تراکنش پیدا نشد." } as const;
    const direction = settlementDirectionFor(transaction.kind);
    if (!direction) return { error: "برای این نوع تراکنش، ثبت تسویه هنوز فعال نیست." } as const;
    if (transaction.amountIrr === null) return { error: "ابتدا مبلغ تراکنش را تکمیل کن تا پرداخت‌ها با آن سنجیده شوند." } as const;
    if (transaction.kind === "funding" && !["loan_payable", "capital_contribution"].includes(transaction.fundingClassification ?? "")) {
      return { error: "پیش از ثبت دریافت وجه، تأمین مالی را به‌عنوان وام یا آورده مشخص کن." } as const;
    }
    if (transaction.status === "posted" || transaction.status === "reversed") return { error: "برای سابقهٔ ثبت‌شده، تسویهٔ تازه باید از مسیر اصلاح حسابداری انجام شود." } as const;
    const existing = await tx.select({ amountIrr: schema.settlements.amountIrr }).from(schema.settlements).where(eq(schema.settlements.transactionId, input.transactionId));
    const settledIrr = existing.reduce((sum, settlement) => sum + settlement.amountIrr, 0n);
    if (settledIrr + input.amountIrr > transaction.amountIrr) return { error: "جمع این تسویه از ماندهٔ پرداخت‌نشده بیشتر می‌شود." } as const;
    const notes = [input.payerName ? `پرداخت‌کننده: ${input.payerName}` : null, input.notes || null].filter(Boolean).join("\n") || null;
    const [settlement] = await tx.insert(schema.settlements).values({ transactionId: input.transactionId, settlementDate: input.settlementDate, amountIrr: input.amountIrr, direction, accountId: null, notes }).returning({ id: schema.settlements.id });
    const nextSettledIrr = settledIrr + input.amountIrr;
    const nextStatus = transaction.kind === "funding" ? transaction.paymentStatus : paymentStatusFromSettlements(transaction.amountIrr, nextSettledIrr);
    await tx.update(schema.transactions).set({ paymentStatus: nextStatus, updatedAt: new Date() }).where(eq(schema.transactions.id, input.transactionId));
    await tx.insert(schema.auditEvents).values({
      companyId: transaction.companyId, actorId: input.actorId, entityType: "settlement", entityId: settlement.id, action: "settlement_recorded",
      afterJson: { transactionId: input.transactionId, settlementDate: input.settlementDate, amountIrr: input.amountIrr.toString(), direction, payerName: input.payerName || null, paymentStatus: nextStatus },
    });
    return { id: settlement.id } as const;
  });
}

export async function linkPaymentReceipt(db: SettlementDb, input: { sourceId: string; targetId: string; actorId: string }) {
  try {
    return await db.transaction(async (tx) => {
      const [source] = await tx.select().from(schema.transactions).where(eq(schema.transactions.id, input.sourceId)).limit(1).for("update");
      if (!source) return { error: "پرداخت یا دریافت پیدا نشد." } as const;
      if (!input.targetId || input.targetId === source.id) return { error: "تراکنش مقصد را انتخاب کن." } as const;
      const [target] = await tx.select().from(schema.transactions).where(and(eq(schema.transactions.id, input.targetId), eq(schema.transactions.companyId, source.companyId))).limit(1).for("update");
      if (!target) return { error: "تراکنش مقصد در شرکت پیدا نشد." } as const;
      const previousSettlements = await tx.select({ amountIrr: schema.settlements.amountIrr }).from(schema.settlements).where(eq(schema.settlements.transactionId, target.id));
      const targetSettledIrr = previousSettlements.reduce((sum, item) => sum + item.amountIrr, 0n);
      const error = paymentLinkError({
        sourceKind: source.kind, targetKind: target.kind, sourceStatus: source.status,
        sourceAmountIrr: source.amountIrr, sourceDate: source.recognitionDate,
        targetAmountIrr: target.amountIrr, alreadyLinked: !!source.relatedTransactionId,
        targetIsClosed: target.status === "posted" || target.status === "reversed", targetSettledIrr,
      });
      if (error) return { error } as const;
      const direction = source.kind === "payment" ? "outflow" : "inflow";
      const [settlement] = await tx.insert(schema.settlements).values({ transactionId: target.id, sourceTransactionId: source.id, settlementDate: source.recognitionDate!, amountIrr: source.amountIrr!, direction, accountId: null, notes: `پیوند از تراکنش ${source.id}` }).returning({ id: schema.settlements.id });
      const nextStatus = paymentStatusFromSettlements(target.amountIrr!, targetSettledIrr + source.amountIrr!);
      await tx.update(schema.transactions).set({ relatedTransactionId: target.id, status: "approved", updatedAt: new Date() }).where(eq(schema.transactions.id, source.id));
      await tx.update(schema.transactions).set({ paymentStatus: nextStatus, updatedAt: new Date() }).where(eq(schema.transactions.id, target.id));
      await tx.insert(schema.auditEvents).values([
        { companyId: source.companyId, actorId: input.actorId, entityType: "transaction", entityId: source.id, action: "payment_receipt_linked", beforeJson: { status: source.status }, afterJson: { relatedTransactionId: target.id, settlementId: settlement.id, kind: source.kind } },
        { companyId: target.companyId, actorId: input.actorId, entityType: "settlement", entityId: settlement.id, action: "settlement_recorded", afterJson: { transactionId: target.id, sourceTransactionId: source.id, settlementDate: source.recognitionDate, amountIrr: source.amountIrr!.toString(), direction, paymentStatus: nextStatus } },
      ]);
      return { targetId: target.id } as const;
    });
  } catch (error) {
    const databaseError = error as { code?: string; constraint?: string };
    if (databaseError.code === "23505" && databaseError.constraint === "settlements_source_transaction_uq") {
      return { error: "این پرداخت یا دریافت قبلاً به تراکنشی پیوند خورده است." } as const;
    }
    throw error;
  }
}
