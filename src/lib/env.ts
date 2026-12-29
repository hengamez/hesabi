import { z } from "zod";
import path from "node:path";

const schema = z.object({
  APP_ENV: z.enum(["development", "demo", "preview", "production", "build"]),
  DATABASE_PROVIDER: z.enum(["local", "neon"]).default("local"),
  PGLITE_DATA_DIR: z.string().optional(),
  LOCAL_DOCUMENTS_DIR: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  DATABASE_URL_UNPOOLED: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().default("http://127.0.0.1:3000"),
  BOOTSTRAP_OWNER_EMAIL: z.string().email().optional(),
  STORAGE_PROVIDER: z.enum(["local", "r2"]).default("local"),
});

export const env = schema.parse({
  APP_ENV: process.env.APP_ENV ?? (process.env.VERCEL_ENV === "production" ? "production" : process.env.VERCEL_ENV === "preview" ? "preview" : undefined),
  DATABASE_PROVIDER: process.env.DATABASE_PROVIDER,
  PGLITE_DATA_DIR: process.env.PGLITE_DATA_DIR,
  LOCAL_DOCUMENTS_DIR: process.env.LOCAL_DOCUMENTS_DIR,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  BOOTSTRAP_OWNER_EMAIL: process.env.BOOTSTRAP_OWNER_EMAIL,
  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER,
});

if (process.env.VERCEL && env.STORAGE_PROVIDER !== "r2") {
  throw new Error("Vercel deployments must use private Cloudflare R2 storage.");
}
if (["development", "demo"].includes(env.APP_ENV)) {
  if (env.DATABASE_PROVIDER !== "local" || env.STORAGE_PROVIDER !== "local") throw new Error(`${env.APP_ENV} must use isolated local PGlite and filesystem storage.`);
  const expectedRoot = env.APP_ENV === "demo" ? ".local-data/demo" : ".local-data/development";
  if (!env.PGLITE_DATA_DIR || path.resolve(env.PGLITE_DATA_DIR) !== path.resolve(expectedRoot, "postgres")) throw new Error(`PGLITE_DATA_DIR must explicitly point to ${expectedRoot}/postgres for ${env.APP_ENV}.`);
  if (!env.LOCAL_DOCUMENTS_DIR || path.resolve(env.LOCAL_DOCUMENTS_DIR) !== path.resolve(expectedRoot, "documents")) throw new Error(`LOCAL_DOCUMENTS_DIR must explicitly point to ${expectedRoot}/documents for ${env.APP_ENV}.`);
}
if (env.APP_ENV === "build" && (env.DATABASE_PROVIDER !== "local" || env.STORAGE_PROVIDER !== "local")) throw new Error("Build-time environment must not connect to hosted databases or storage.");
if (process.env.VERCEL && env.DATABASE_PROVIDER !== "neon") {
  throw new Error("Vercel deployments must use an isolated Neon PostgreSQL database.");
}
if (["production", "preview"].includes(env.APP_ENV) && env.DATABASE_PROVIDER !== "neon") {
  throw new Error(`${env.APP_ENV} must use Neon PostgreSQL. Local databases are disabled for deployed environments.`);
}
if (env.DATABASE_PROVIDER === "neon" && !env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required when DATABASE_PROVIDER=neon.");
}
if (env.APP_ENV === "production" && !env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET must be configured in production.");
}
