import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { seedLocalMockDataFor } from "@/app/actions";

export const runtime = "nodejs";
export async function POST() {
  if (env.APP_ENV !== "demo" || env.DATABASE_PROVIDER !== "local" || env.STORAGE_PROVIDER !== "local") {
    return NextResponse.json({ error: "داده نمونه فقط روی محیط دمو در دسترس است." }, { status: 403 });
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "ابتدا وارد برنامه شو." }, { status: 401 });
  const result = await seedLocalMockDataFor(session.user.id);
  return NextResponse.json(result, { status: result.error ? 400 : 200 });
}
