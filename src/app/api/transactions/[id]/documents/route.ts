import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { currentDocumentPeriod, getDocumentStorage } from "@/lib/storage";
import { detectMime } from "@/lib/document-validation";
export const runtime = "nodejs";
const MAX_SIZE = 15 * 1024 * 1024;
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return NextResponse.json({ error: "برای پیوست سند وارد حساب شوید." }, { status: 401 });
  if ((process.env.STORAGE_PROVIDER ?? "local") !== "local") return NextResponse.json({ error: "برای فضای ابری از مسیر بارگذاری مستقیم استفاده کنید." }, { status: 400 });
  const { id } = await params; const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, id)).limit(1);
  if (!transaction) return NextResponse.json({ error: "تراکنش پیدا نشد." }, { status: 404 });
  const data = await request.formData();
  const files = data.getAll("files").filter((item): item is File => typeof item === "object" && item !== null && "arrayBuffer" in item);
  if (!files.length) return NextResponse.json({ error: "یک یا چند فایل انتخاب کنید." }, { status: 400 });
  if (files.some((file) => file.size < 1 || file.size > MAX_SIZE)) return NextResponse.json({ error: "حجم هر فایل باید کمتر از ۱۵ مگابایت باشد." }, { status: 413 });
  if (files.length > 10) return NextResponse.json({ error: "حداکثر ۱۰ فایل را در هر نوبت پیوست کنید." }, { status: 400 });
  const prepared: { file: File; bytes: Uint8Array; mimeType: string; sha256: string }[] = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer()); const mimeType = detectMime(bytes, file.type);
    if (!mimeType) return NextResponse.json({ error: `نوع فایل «${file.name}» پشتیبانی نمی‌شود. PDF، JPG، PNG یا WebP انتخاب کنید.` }, { status: 415 });
    prepared.push({ file, bytes, mimeType, sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  const storage = getDocumentStorage(); const added = []; const duplicates = [];
  for (const { file, bytes, mimeType, sha256 } of prepared) {
    const existing = await db.select({ id: schema.documents.id, originalName: schema.documents.originalName }).from(schema.documents).where(and(eq(schema.documents.companyId, transaction.companyId), eq(schema.documents.sha256, sha256), eq(schema.documents.status, "ready")));
    const period = currentDocumentPeriod(); const objectKey = `${period.fiscalYear}/${period.month}/${period.id}`;
    await storage.put(objectKey, bytes, mimeType);
    try {
      const [document] = await db.transaction(async (tx) => {
        const [created] = await tx.insert(schema.documents).values({ companyId: transaction.companyId, transactionId: transaction.id, storageProvider: "local", objectKey, originalName: file.name.slice(0, 255), mimeType, sizeBytes: file.size, sha256, status: "ready", uploadedBy: session.user.id }).returning({ id: schema.documents.id, originalName: schema.documents.originalName });
        await tx.insert(schema.auditEvents).values({ companyId: transaction.companyId, actorId: session.user.id, entityType: "document", entityId: created.id, action: "document_attached", afterJson: { transactionId: transaction.id, sha256, sizeBytes: file.size } });
        return [created];
      });
      added.push(document); if (existing.length) duplicates.push({ fileName: file.name, matches: existing.map((match) => match.originalName) });
    } catch (error) { await storage.delete(objectKey); throw error; }
  }
  return NextResponse.json({ added, duplicates });
}
