import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { currentDocumentPeriod, getDocumentStorage } from "@/lib/storage";
export const runtime = "nodejs";
const inputSchema = z.object({ transactionId: z.string().uuid(), originalName: z.string().trim().min(1).max(255), mimeType: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]), sizeBytes: z.number().int().positive().max(100 * 1024 * 1024), sha256: z.string().regex(/^[a-f0-9]{64}$/) });
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers }); if (!session) return NextResponse.json({ error: "ابتدا وارد حساب شوید." }, { status: 401 });
  if (process.env.STORAGE_PROVIDER !== "r2") return NextResponse.json({ error: "بارگذاری مستقیم ابری فعال نیست." }, { status: 400 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: "مشخصات فایل معتبر نیست." }, { status: 400 });
  const input = parsed.data; const db = getDb(); const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, input.transactionId)).limit(1);
  if (!transaction) return NextResponse.json({ error: "تراکنش پیدا نشد." }, { status: 404 });
  const existing = await db.select({ originalName: schema.documents.originalName }).from(schema.documents).where(and(eq(schema.documents.companyId, transaction.companyId), eq(schema.documents.sha256, input.sha256), eq(schema.documents.status, "ready")));
  const period = currentDocumentPeriod(); const documentId = crypto.randomUUID(); const objectKey = `${period.fiscalYear}/${period.month}/${documentId}`;
  const [document] = await db.insert(schema.documents).values({ id: documentId, companyId: transaction.companyId, transactionId: transaction.id, storageProvider: "r2", objectKey, originalName: input.originalName, mimeType: input.mimeType, sizeBytes: input.sizeBytes, sha256: input.sha256, status: "uploading", uploadedBy: session.user.id }).returning({ id: schema.documents.id });
  try { const uploadUrl = await getDocumentStorage().createUploadUrl(objectKey, input.mimeType); return NextResponse.json({ documentId: document.id, uploadUrl, duplicates: existing.map((match) => match.originalName) }); }
  catch { await db.delete(schema.documents).where(eq(schema.documents.id, document.id)); return NextResponse.json({ error: "فضای اسناد در دسترس نیست." }, { status: 503 }); }
}
