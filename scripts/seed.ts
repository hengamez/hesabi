import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../src/lib/db/schema";
import path from "node:path";
import { env } from "../src/lib/env";
import { assertInitializedLocalEnvironment } from "../src/lib/local-environment";
if (env.APP_ENV !== "development" || env.DATABASE_PROVIDER !== "local" || !env.PGLITE_DATA_DIR || !env.LOCAL_DOCUMENTS_DIR) throw new Error("Base data seed is restricted to the explicitly configured development environment.");
const dir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
assertInitializedLocalEnvironment("development", dir, path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR));
const client = new PGlite(dir);
try {
  await client.waitReady;
  const db = drizzle(client, { schema });
  await db.transaction(async (tx) => {
    let [company] = await tx.select().from(schema.companies).where(eq(schema.companies.displayName, "YouX Studio")).limit(1);
    if (!company) [company] = await tx.insert(schema.companies).values({ legalName: "YouX Studio", displayName: "YouX Studio" }).returning();
    const projectData = [
      { code: "GENERAL", nameFa: "هزینه‌های عمومی YouX", isGeneral: true },
      { code: "PEYDA", nameFa: "پیدا", isGeneral: false },
      { code: "TAKTIK", nameFa: "تاکتیک", isGeneral: false },
    ];
    for (const project of projectData) {
      const [existing] = await tx.select().from(schema.projects).where(eq(schema.projects.code, project.code)).limit(1);
      if (!existing) await tx.insert(schema.projects).values({ ...project, companyId: company.id });
    }
    const expenseCategories = ["میزبانی و زیرساخت", "دامنه و اشتراک‌ها", "نرم‌افزار و ابزارها", "توسعه محصول", "طراحی و محتوا", "اجاره دفتر", "بازاریابی", "خدمات تخصصی", "کارمزد بانکی", "مالیات و امور حقوقی", "سایر هزینه‌ها"];
    for (const [sortOrder, nameFa] of expenseCategories.entries()) {
      const [existing] = await tx.select().from(schema.categories).where(eq(schema.categories.nameFa, nameFa)).limit(1);
      if (!existing) await tx.insert(schema.categories).values({ companyId: company.id, nameFa, kind: "expense", sortOrder, defaultAccountId: null });
    }
    for (const nameFa of ["درآمد خدمات", "سایر درآمدها"]) {
      const [existing] = await tx.select().from(schema.categories).where(eq(schema.categories.nameFa, nameFa)).limit(1);
      if (!existing) await tx.insert(schema.categories).values({ companyId: company.id, nameFa, kind: "income", sortOrder: 0, defaultAccountId: null });
    }
  });
  console.log("Company, projects, and user-facing categories are ready. No financial records or opening balances were created.");
} finally { await client.close(); }
