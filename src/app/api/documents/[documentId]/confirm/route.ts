import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { getDocumentStorage } from "@/lib/storage";
export const runtime = "nodejs";
export async function POST(request: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers }); if (!session) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
  const { documentId } = await params; const db = getDb();
  const [document] = await db.select().from(schema.documents).where(and(eq(schema.documents.id, documentId), eq(schema.documents.uploadedBy, session.user.id))).limit(1);
  if (!document || document.storageProvider !== "r2" || document.status !== "uploading") return NextResponse.json({ error: "بارگذاری پیدا نشد." }, { status: 404 });
  const storage = getDocumentStorage();
  try {
    const head = await storage.head(document.objectKey); if (head.contentLength !== document.sizeBytes) return NextResponse.json({ error: "اندازه فایل با مشخصات ارسالی مطابقت ندارد." }, { status: 400 });
    const fetched = await storage.get(document.objectKey); const bytes = new Uint8Array(await new Response(fetched.body).arrayBuffer());
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== document.sha256) { await storage.delete(document.objectKey); await db.delete(schema.documents).where(eq(schema.documents.id, document.id)); return NextResponse.json({ error: "بررسی یکپارچگی فایل ناموفق بود؛ فایل حذف شد." }, { status: 400 }); }
    await db.transaction(async (tx) => { await tx.update(schema.documents).set({ status: "ready" }).where(eq(schema.documents.id, document.id)); await tx.insert(schema.auditEvents).values({ companyId: document.companyId, actorId: session.user.id, entityType: "document", entityId: document.id, action: "document_attached", afterJson: { transactionId: document.transactionId, sha256, sizeBytes: document.sizeBytes } }); });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "فایل در فضای خصوصی تأیید نشد." }, { status: 503 }); }
}
