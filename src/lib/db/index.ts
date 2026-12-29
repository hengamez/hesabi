import "server-only";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { env } from "@/lib/env";
import * as schema from "./schema";
import { assertInitializedLocalEnvironment } from "@/lib/local-environment";

export type Database = ReturnType<typeof drizzlePg<typeof schema>>;
const globalForDb = globalThis as typeof globalThis & { __youxDb?: Database; __youxLocalClient?: PGlite; __youxPool?: Pool };
let database = globalForDb.__youxDb;
let localClient = globalForDb.__youxLocalClient;
let pool = globalForDb.__youxPool;

export function getDb(): Database {
  if (database) return database;
  if (env.DATABASE_PROVIDER === "neon") {
    pool = new Pool({ connectionString: env.DATABASE_URL, max: 1, idleTimeoutMillis: 5_000, ssl: { rejectUnauthorized: true } });
    if (process.env.VERCEL) attachDatabasePool(pool);
    database = drizzlePg(pool, { schema }) as unknown as Database;
    globalForDb.__youxDb = database; globalForDb.__youxPool = pool;
    return database;
  }
  // Next build loads server modules in parallel worker processes. Each worker
  // needs only a disposable database handle; sharing the persistent PGlite
  // directory there can corrupt its WAL. Runtime development still uses the
  // persistent local database.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    localClient = new PGlite();
  } else {
    if (!env.PGLITE_DATA_DIR) throw new Error("PGLITE_DATA_DIR is not configured; refuse to open an ambiguous local database.");
    const dir = path.resolve(process.cwd(), env.PGLITE_DATA_DIR);
    if (env.APP_ENV !== "development" && env.APP_ENV !== "demo") throw new Error(`PGlite cannot be used in ${env.APP_ENV}.`);
    assertInitializedLocalEnvironment(env.APP_ENV, dir, path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR ?? ""));
    localClient = new PGlite(dir);
  }
  database = drizzlePglite(localClient, { schema }) as unknown as Database;
  globalForDb.__youxDb = database; globalForDb.__youxLocalClient = localClient;
  return database;
}

export async function closeDb() {
  await pool?.end();
  await localClient?.close();
  database = undefined;
  pool = undefined;
  localClient = undefined;
  delete globalForDb.__youxDb; delete globalForDb.__youxPool; delete globalForDb.__youxLocalClient;
}

export { schema };
