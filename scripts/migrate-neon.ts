import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
const url = process.env.DATABASE_URL_UNPOOLED;
if (process.env.APP_ENV === "production") throw new Error("Production migration is intentionally not runnable from a local developer command.");
if (process.env.DATABASE_PROVIDER !== "neon" || !url) throw new Error("Set DATABASE_PROVIDER=neon and DATABASE_URL_UNPOOLED to the isolated non-production Neon direct connection.");
if (url.includes("-pooler.")) throw new Error("Migrations require a direct Neon connection, not the pooled runtime URL.");
const pool = new Pool({ connectionString: url, max: 1, ssl: { rejectUnauthorized: true } });
try { await migrate(drizzle(pool), { migrationsFolder: "./drizzle" }); console.log("Neon migrations applied to the configured non-production database."); }
finally { await pool.end(); }
