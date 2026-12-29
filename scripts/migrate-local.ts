import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import path from "node:path";
import { env } from "../src/lib/env";
import { assertInitializedLocalEnvironment } from "../src/lib/local-environment";
if (env.APP_ENV !== "development" && env.APP_ENV !== "demo") throw new Error("Local migrations are allowed only for explicitly configured development or demo environments.");
if (env.DATABASE_PROVIDER !== "local" || !env.PGLITE_DATA_DIR || !env.LOCAL_DOCUMENTS_DIR) throw new Error("Set explicit local provider and environment-specific database/document paths.");
const dir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
assertInitializedLocalEnvironment(env.APP_ENV, dir, path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR));
const client = new PGlite(dir);
try {
  await client.waitReady;
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log(`${env.APP_ENV} PGlite migrations applied at ${dir}.`);
} finally { await client.close(); }
