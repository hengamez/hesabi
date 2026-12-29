import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/lib/db/schema";
import type { Database } from "@/lib/db";
import { linkPaymentReceipt, recordSettlement } from "@/lib/settlement-writes";
import { validateTransferAccounts } from "@/lib/financial-accounts";

describe("database financial invariants", () => {
  const client = new PGlite();

  beforeAll(async () => {
    await client.waitReady;
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    await client.exec(`
      INSERT INTO companies (id, legal_name, display_name) VALUES ('00000000-0000-0000-0000-000000000001', 'Test LLC', 'Test');
      INSERT INTO transactions (id, company_id, kind, description, created_by)
        VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'expense', 'Test', 'test-user');
      INSERT INTO projects (id, company_id, code, name_fa)
        VALUES ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'TEST', 'آزمایش');
      INSERT INTO transactions (id, company_id, kind, amount_irr, recognition_date, description, created_by)
        VALUES
          ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'expense', 2000, '2026-01-01', 'Concurrent settlement target', 'test-user'),
          ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'payment', 600, '2026-01-02', 'Concurrent payment source', 'test-user'),
          ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'expense', 1000, '2026-01-01', 'Alternate settlement target', 'test-user');
      INSERT INTO financial_accounts (id, company_id, kind, name, bank_name, identifier_last_four)
        VALUES
          ('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'bank', 'حساب آزمایش', 'بانک نمونه', '1234'),
          ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'cash', 'صندوق آزمایش', NULL, NULL);
      INSERT INTO companies (id, legal_name, display_name) VALUES ('00000000-0000-0000-0000-000000000009', 'Other LLC', 'Other');
      INSERT INTO financial_accounts (id, company_id, kind, name, bank_name) VALUES ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000009', 'bank', 'حساب شرکت دیگر', 'بانک نمونه');
      INSERT INTO financial_accounts (id, company_id, kind, name, active) VALUES ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'cash', 'صندوق غیرفعال', false);
    `);
  });

  afterAll(async () => { await client.close(); });

  it("rejects zero or negative settlement amounts and unknown directions in PostgreSQL", async () => {
    await expect(client.exec(`INSERT INTO settlements (transaction_id, settlement_date, amount_irr, direction) VALUES ('00000000-0000-0000-0000-000000000002', '2026-01-01', 0, 'outflow')`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO settlements (transaction_id, settlement_date, amount_irr, direction) VALUES ('00000000-0000-0000-0000-000000000002', '2026-01-01', -1, 'outflow')`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO settlements (transaction_id, settlement_date, amount_irr, direction) VALUES ('00000000-0000-0000-0000-000000000002', '2026-01-01', 1, 'sideways')`)).rejects.toThrow();
  });

  it("rejects invalid allocation percentages in PostgreSQL", async () => {
    await expect(client.exec(`INSERT INTO transaction_allocations (transaction_id, project_id, basis_points) VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 0)`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO transaction_allocations (transaction_id, project_id, basis_points) VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 10001)`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO transaction_allocations (transaction_id, project_id, basis_points) VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 10000)`)).resolves.toBeDefined();
  });

  it("validates cash/bank account metadata and distinct transfer accounts in PostgreSQL", async () => {
    await expect(client.exec(`INSERT INTO financial_accounts (company_id, kind, name, identifier_last_four) VALUES ('00000000-0000-0000-0000-000000000001', 'wallet', 'نوع نامعتبر', '1234')`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO financial_accounts (company_id, kind, name, identifier_last_four) VALUES ('00000000-0000-0000-0000-000000000001', 'bank', 'رقم نامعتبر', '12A4')`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO transactions (company_id, kind, description, source_financial_account_id, destination_financial_account_id, created_by) VALUES ('00000000-0000-0000-0000-000000000001', 'transfer', 'انتقال نامعتبر', '00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000007', 'test-user')`)).rejects.toThrow();
    await expect(client.exec(`INSERT INTO transactions (company_id, kind, description, source_financial_account_id, destination_financial_account_id, created_by) VALUES ('00000000-0000-0000-0000-000000000001', 'transfer', 'انتقال معتبر', '00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000008', 'test-user')`)).resolves.toBeDefined();
  });

  it("only allows active transfer accounts owned by the transaction company", async () => {
    const db = drizzle(client, { schema }) as unknown as Database;
    expect(await validateTransferAccounts(db, "00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000007", "00000000-0000-0000-0000-000000000008")).toBeNull();
    expect(await validateTransferAccounts(db, "00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000007", "00000000-0000-0000-0000-000000000007")).toMatch("متفاوت");
    expect(await validateTransferAccounts(db, "00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000007", "00000000-0000-0000-0000-000000000010")).toMatch("فعال نیست");
    expect(await validateTransferAccounts(db, "00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000007", "00000000-0000-0000-0000-000000000011")).toMatch("فعال نیست");
  });

  it("serializes competing settlements and leaves no writes for the losing request", async () => {
    const db = drizzle(client, { schema }) as unknown as Database;
    const attempts = await Promise.all([
      recordSettlement(db, { transactionId: "00000000-0000-0000-0000-000000000004", actorId: "test-user", settlementDate: "2026-01-03", amountIrr: 1200n }),
      recordSettlement(db, { transactionId: "00000000-0000-0000-0000-000000000004", actorId: "test-user", settlementDate: "2026-01-04", amountIrr: 1200n }),
    ]);

    expect(attempts.filter((result) => "id" in result)).toHaveLength(1);
    expect(attempts.filter((result) => "error" in result)).toHaveLength(1);
    const settlements = await client.query<{ total: string; count: number }>(`SELECT COALESCE(SUM(amount_irr), 0)::text AS total, COUNT(*)::int AS count FROM settlements WHERE transaction_id = '00000000-0000-0000-0000-000000000004'`);
    const audits = await client.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM audit_events WHERE entity_type = 'settlement' AND entity_id IN (SELECT id FROM settlements WHERE transaction_id = '00000000-0000-0000-0000-000000000004')`);
    const obligation = await client.query<{ payment_status: string }>(`SELECT payment_status FROM transactions WHERE id = '00000000-0000-0000-0000-000000000004'`);
    expect(BigInt(settlements.rows[0]!.total)).toBeLessThanOrEqual(2000n);
    expect(settlements.rows[0]!.count).toBe(1);
    expect(audits.rows[0]!.count).toBe(1);
    expect(obligation.rows[0]!.payment_status).toBe("partial");
  });

  it("allows one concurrent link per payment source and rolls back the losing link", async () => {
    const db = drizzle(client, { schema }) as unknown as Database;
    const attempts = await Promise.all([
      linkPaymentReceipt(db, { sourceId: "00000000-0000-0000-0000-000000000005", targetId: "00000000-0000-0000-0000-000000000004", actorId: "test-user" }),
      linkPaymentReceipt(db, { sourceId: "00000000-0000-0000-0000-000000000005", targetId: "00000000-0000-0000-0000-000000000006", actorId: "test-user" }),
    ]);

    expect(attempts.filter((result) => "targetId" in result)).toHaveLength(1);
    expect(attempts.filter((result) => "error" in result)).toHaveLength(1);
    const links = await client.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM settlements WHERE source_transaction_id = '00000000-0000-0000-0000-000000000005'`);
    const source = await client.query<{ status: string; related_transaction_id: string | null }>(`SELECT status, related_transaction_id FROM transactions WHERE id = '00000000-0000-0000-0000-000000000005'`);
    const targetTotals = await client.query<{ total: string }>(`SELECT COALESCE(SUM(amount_irr), 0)::text AS total FROM settlements WHERE transaction_id IN ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000006')`);
    const linkAudits = await client.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM audit_events WHERE entity_type = 'transaction' AND entity_id = '00000000-0000-0000-0000-000000000005' AND action = 'payment_receipt_linked'`);
    expect(links.rows[0]!.count).toBe(1);
    expect(source.rows[0]!.status).toBe("approved");
    expect(source.rows[0]!.related_transaction_id).not.toBeNull();
    expect(BigInt(targetTotals.rows[0]!.total)).toBe(1800n);
    expect(linkAudits.rows[0]!.count).toBe(1);
  });
});
