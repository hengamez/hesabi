import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const token = process.env.BOOTSTRAP_TOKEN;
  if (!token || env.APP_ENV === "preview") return NextResponse.json({ error: "راه‌اندازی حساب در این محیط فعال نیست." }, { status: 403 });
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload.token !== "string" || payload.token.length !== token.length || payload.token !== token) return NextResponse.json({ error: "رمز راه‌اندازی معتبر نیست." }, { status: 403 });
  const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 80) : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = typeof payload.password === "string" ? payload.password : "";
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 12 || password.length > 128) return NextResponse.json({ error: "اطلاعات حساب را بررسی کنید." }, { status: 400 });
  if (env.BOOTSTRAP_OWNER_EMAIL && email !== env.BOOTSTRAP_OWNER_EMAIL.toLowerCase()) return NextResponse.json({ error: "ایمیل با حساب مدیر تعیین‌شده مطابقت ندارد." }, { status: 403 });
  const db = getDb();
  const [{ value }] = await db.select({ value: count() }).from(schema.user);
  if (value > 0) return NextResponse.json({ error: "حساب مدیر قبلاً ساخته شده است." }, { status: 409 });
  const [claim] = await db.insert(schema.bootstrapClaim).values({ id: "owner" }).onConflictDoNothing().returning({ id: schema.bootstrapClaim.id });
  if (!claim) return NextResponse.json({ error: "راه‌اندازی حساب مدیر قبلاً شروع یا تکمیل شده است." }, { status: 409 });
  try {
    const response = await auth.api.signUpEmail({ body: { name, email, password }, asResponse: true });
    if (!response.ok) {
      await db.delete(schema.bootstrapClaim).where(eq(schema.bootstrapClaim.id, "owner"));
      return NextResponse.json({ error: "ساخت حساب انجام نشد." }, { status: 400 });
    }
    const result = NextResponse.json({ ok: true });
    response.headers.getSetCookie().forEach((cookie) => result.headers.append("set-cookie", cookie));
    return result;
  } catch {
    const [{ value: userCount }] = await db.select({ value: count() }).from(schema.user);
    if (userCount === 0) await db.delete(schema.bootstrapClaim).where(eq(schema.bootstrapClaim.id, "owner"));
    return NextResponse.json({ error: "ساخت حساب انجام نشد. پایگاه داده را بررسی کنید." }, { status: 400 });
  }
}
