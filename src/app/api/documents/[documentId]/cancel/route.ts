import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { getDocumentStorage } from "@/lib/storage";
export const runtime = "nodejs";
export async function POST(request: Request,{params}:{params:Promise<{documentId:string}>}) {
 const session=await auth.api.getSession({headers:request.headers}); if(!session)return NextResponse.json({error:"ابتدا وارد حساب شوید."},{status:401});
 const {documentId}=await params; const db=getDb(); const [doc]=await db.select().from(schema.documents).where(and(eq(schema.documents.id,documentId),eq(schema.documents.uploadedBy,session.user.id),eq(schema.documents.status,"uploading"))).limit(1);
 if(!doc)return NextResponse.json({ok:true}); await getDocumentStorage().delete(doc.objectKey); await db.delete(schema.documents).where(eq(schema.documents.id,doc.id)); return NextResponse.json({ok:true});
}
