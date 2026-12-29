import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
export const runtime = "nodejs";
const handlers = toNextJsHandler(auth);
export const GET = handlers.GET;
export async function POST(request: Request) {
  // Account creation is only exposed through the guarded one-time setup route.
  if (new URL(request.url).pathname.endsWith("/sign-up/email")) return NextResponse.json({ error: "Account creation is closed." }, { status: 404 });
  return handlers.POST(request);
}
