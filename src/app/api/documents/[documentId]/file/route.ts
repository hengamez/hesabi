import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { getDocumentStorage } from "@/lib/storage";
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers }); if (!session) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
  const { documentId } = await params; const [document] = await getDb().select().from(schema.documents).where(and(eq(schema.documents.id, documentId), eq(schema.documents.status, "ready"))).limit(1);
  if (!document) return NextResponse.json({ error: "سند پیدا نشد." }, { status: 404 });
  try {
    const result = await getDocumentStorage().get(document.objectKey);
    const safeName = document.originalName.replace(/[\r\n"\\]/g, "_");
    return new Response(result.body, { headers: { "content-type": document.mimeType, "content-length": String(document.sizeBytes), "content-disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(document.originalName)}`, "cache-control": "private, no-store, max-age=0", "x-content-type-options": "nosniff" } });
  } catch { return NextResponse.json({ error: "خواندن فایل انجام نشد." }, { status: 503 }); }
}
