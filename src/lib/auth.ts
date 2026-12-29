import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db";
import { authSchema } from "@/lib/db/auth-schema";
import { env } from "@/lib/env";

const localSecret = "youx-finance-local-development-secret-change-before-deploy";
if (env.APP_ENV !== "development" && !env.BETTER_AUTH_SECRET) throw new Error("Set BETTER_AUTH_SECRET before starting outside local development.");

export const auth = betterAuth({
  appName: "حسابی",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET ?? localSecret,
  database: drizzleAdapter(getDb(), { provider: "pg", schema: authSchema, transaction: true }),
  emailAndPassword: { enabled: true, requireEmailVerification: false, minPasswordLength: 12, maxPasswordLength: 128 },
  advanced: { useSecureCookies: env.APP_ENV === "production", cookiePrefix: "youx_finance" },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 12, freshAge: 60 * 10 },
  trustedOrigins: [env.BETTER_AUTH_URL],
  plugins: [nextCookies()],
});
