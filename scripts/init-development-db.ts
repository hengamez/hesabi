import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/lib/db/schema";
import { env } from "../src/lib/env";
import { localEnvironmentMarker, localEnvironmentRoot } from "../src/lib/local-environment";

if (env.APP_ENV !== "development" || env.DATABASE_PROVIDER !== "local" || env.STORAGE_PROVIDER !== "local") throw new Error("Development initialization requires explicit APP_ENV=development with local PGlite and storage.");
if (!env.PGLITE_DATA_DIR || !env.LOCAL_DOCUMENTS_DIR) throw new Error("Development PGlite and document paths must be explicit.");
const root = localEnvironmentRoot("development");
const databaseDir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
const documentsDir = path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR);
if (databaseDir !== path.join(root, "postgres") || documentsDir !== path.join(root, "documents")) throw new Error("Development paths do not match the dedicated development directory.");
if (existsSync(databaseDir)) throw new Error(`Development database already exists at ${databaseDir}; refusing to overwrite it.`);
if (existsSync(root) && readdirSync(root).length) throw new Error(`Development directory already contains files at ${root}; inspect and recover manually before initialization.`);

mkdirSync(root, { recursive: true, mode: 0o700 });
mkdirSync(documentsDir, { recursive: true, mode: 0o700 });
const client = new PGlite(databaseDir);
try {
  await client.waitReady;
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.transaction(async (tx) => {
    const [company] = await tx.insert(schema.companies).values({ legalName: "YouX Studio", displayName: "YouX Studio" }).returning();
    for (const project of [
      { code: "GENERAL", nameFa: "هزینه‌های عمومی YouX", isGeneral: true },
      { code: "PEYDA", nameFa: "پیدا", isGeneral: false },
      { code: "TAKTIK", nameFa: "تاکتیک", isGeneral: false },
    ]) await tx.insert(schema.projects).values({ ...project, companyId: company.id });
    const expense = ["میزبانی و زیرساخت", "دامنه و اشتراک‌ها", "نرم‌افزار و ابزارها", "توسعه محصول", "طراحی و محتوا", "اجاره دفتر", "بازاریابی", "خدمات تخصصی", "کارمزد بانکی", "مالیات و امور حقوقی", "سایر هزینه‌ها"];
    for (const [sortOrder, nameFa] of expense.entries()) await tx.insert(schema.categories).values({ companyId: company.id, nameFa, kind: "expense", sortOrder });
    for (const [sortOrder, nameFa] of ["درآمد خدمات", "سایر درآمدها"].entries()) await tx.insert(schema.categories).values({ companyId: company.id, nameFa, kind: "income", sortOrder });
  });
  writeFileSync(path.join(root, ".youx-environment.json"), localEnvironmentMarker("development"), { flag: "wx", mode: 0o600 });
  console.log(`Persistent development database initialized at ${databaseDir}. No financial transactions, contacts, accounts, or opening balances were seeded.`);
} catch (error) {
  console.error("Development initialization failed. Files were left in place; inspect them before any retry.");
  throw error;
} finally { await client.close(); }
