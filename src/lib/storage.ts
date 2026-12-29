import "server-only";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";

export type StorageProviderName = "local" | "r2";
export interface DocumentStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: ReadableStream<Uint8Array>; contentLength?: number; contentType?: string }>;
  head(key: string): Promise<{ contentLength?: number; contentType?: string }>;
  delete(key: string): Promise<void>;
  createUploadUrl(key: string, contentType: string): Promise<string>;
}
const safeKey = (key: string) => {
  if (!/^[0-9]{4}\/([0-9]{2}|staging)\/[0-9a-f-]{36}$/.test(key)) throw new Error("Invalid document key.");
  return key;
};
class LocalDocumentStorage implements DocumentStorage {
  private root = env.LOCAL_DOCUMENTS_DIR ? path.resolve(process.cwd(), env.LOCAL_DOCUMENTS_DIR) : "";
  constructor() { if (!this.root) throw new Error("LOCAL_DOCUMENTS_DIR is not configured; refuse to open ambiguous local document storage."); }
  async put(key: string, bytes: Uint8Array) { const safe = safeKey(key); const file = path.join(this.root, safe); await mkdir(path.dirname(file), { recursive: true, mode: 0o700 }); await writeFile(file, bytes, { flag: "wx", mode: 0o600 }); }
  async get(key: string) { const file = path.join(this.root, safeKey(key)); const bytes = await readFile(file); return { body: new Response(bytes).body!, contentLength: bytes.length }; }
  async head(key: string) { const file = path.join(this.root, safeKey(key)); const bytes = await readFile(file); return { contentLength: bytes.length }; }
  async delete(key: string) { const { unlink } = await import("node:fs/promises"); await unlink(path.join(this.root, safeKey(key))).catch(() => undefined); }
  async createUploadUrl(key: string, contentType: string): Promise<string> { void key; void contentType; throw new Error("Local uploads use the authenticated upload route."); }
}
class R2DocumentStorage implements DocumentStorage {
  private bucket = process.env.R2_BUCKET;
  private client = new S3Client({ region: "auto", endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, forcePathStyle: true, credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! } });
  constructor() { if (!this.bucket || !process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) throw new Error("R2 server credentials are not configured."); }
  async put(key: string, bytes: Uint8Array, contentType: string) { await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: safeKey(key), Body: bytes, ContentType: contentType })); }
  async get(key: string) { const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: safeKey(key) })); if (!result.Body) throw new Error("Document object is empty."); return { body: result.Body.transformToWebStream() as ReadableStream<Uint8Array>, contentLength: result.ContentLength, contentType: result.ContentType }; }
  async head(key: string) { const result = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: safeKey(key) })); return { contentLength: result.ContentLength, contentType: result.ContentType }; }
  async delete(key: string) { await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey(key) })); }
  async createUploadUrl(key: string, contentType: string) { return getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.bucket, Key: safeKey(key), ContentType: contentType }), { expiresIn: 300 }); }
}
let storage: DocumentStorage | undefined;
export function getDocumentStorage(): DocumentStorage {
  if (storage) return storage;
  const provider = env.STORAGE_PROVIDER;
  if (provider === "local") storage = new LocalDocumentStorage();
  else if (provider === "r2") storage = new R2DocumentStorage();
  else throw new Error("Unsupported document storage provider.");
  return storage as DocumentStorage;
}
export function currentDocumentPeriod() {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const fiscalYear = month >= 7 ? year : year - 1;
  return { fiscalYear: String(fiscalYear), month: String(month).padStart(2, "0"), id: randomUUID() };
}
