import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "@/lib/db";
import * as schema from "@/lib/db/schema";

type FinancialAccountReader = Pick<Database, "select">;

export async function validateTransferAccounts(db: FinancialAccountReader, companyId: string, sourceId: string, destinationId: string): Promise<string | null> {
  const selectedIds = [sourceId, destinationId].filter(Boolean);
  if (new Set(selectedIds).size !== selectedIds.length) return "حساب مبدأ و مقصد انتقال باید متفاوت باشند.";
  if (!selectedIds.length) return null;
  const selected = await db.select({ id: schema.financialAccounts.id, active: schema.financialAccounts.active })
    .from(schema.financialAccounts)
    .where(and(eq(schema.financialAccounts.companyId, companyId), inArray(schema.financialAccounts.id, selectedIds)));
  if (selected.length !== selectedIds.length || selected.some((account) => !account.active)) {
    return "حساب انتخاب‌شده فعال نیست یا به این شرکت تعلق ندارد.";
  }
  return null;
}
