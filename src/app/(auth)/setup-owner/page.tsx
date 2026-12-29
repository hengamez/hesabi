import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { SetupOwnerForm } from "@/components/setup-owner-form";
import { HesabiBrand } from "@/components/layout/hesabi-brand";
import { env } from "@/lib/env";
export default async function SetupOwnerPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/");
  const [{ value }] = await getDb().select({ value: count() }).from(schema.user);
  const [claim] = await getDb().select().from(schema.bootstrapClaim).where(eq(schema.bootstrapClaim.id, "owner")).limit(1);
  if (value > 0 || claim) redirect("/sign-in");
  return <div className="min-h-screen bg-[#f6f9fc] px-5 py-12" dir="rtl"><div className="mx-auto max-w-[440px]"><div className="mb-4 flex justify-center"><HesabiBrand centered /></div><div className="mb-6 flex justify-center"><span className={`rounded-full px-3 py-1 text-[11px] font-bold ${env.APP_ENV === "demo" ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-blue-800"}`}>{env.APP_ENV === "demo" ? "محیط دمو" : "محیط توسعه"}</span></div><div className="rounded-[28px] border border-border bg-white p-7 shadow-soft sm:p-9"><h1 className="text-xl font-extrabold">راه‌اندازی حساب مدیر</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">این مرحله فقط برای ساخت اولین حساب است و به رمز راه‌اندازی همین محیط نیاز دارد.</p><SetupOwnerForm /></div></div></div>;
}
