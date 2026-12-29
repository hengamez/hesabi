"use client";
import { useRef, useState } from "react";
import { AlertTriangle, Download, FilePlus2, FileText, LoaderCircle, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
type ExistingDocument = { id: string; originalName: string; mimeType: string; sizeBytes: number; uploadedAt: string };
export function DocumentManager({ transactionId, provider, initialDocuments }: { transactionId: string; provider: "local" | "r2"; initialDocuments: ExistingDocument[] }) {
  const [documents, setDocuments] = useState(initialDocuments); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [duplicates, setDuplicates] = useState<string[]>([]); const input = useRef<HTMLInputElement>(null);
  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMessage(""); setDuplicates([]);
    try {
      if (provider === "local") {
        const data = new FormData(); Array.from(files).forEach((file) => data.append("files", file));
        const response = await fetch(`/api/transactions/${transactionId}/documents`, { method: "POST", body: data }); const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "بارگذاری انجام نشد.");
        setDocuments((current) => [...current, ...body.added.map((doc: {id:string;originalName:string}) => ({...doc,mimeType:"",sizeBytes:0,uploadedAt:new Date().toISOString()}))]);
        if (body.duplicates?.length) setDuplicates(body.duplicates.map((item: { fileName: string; matches: string[] }) => `${item.fileName} با ${item.matches.join("، ")} هم‌هش است.`));
        setMessage(`${body.added.length} فایل به تراکنش پیوست شد.`);
      } else {
        const added: ExistingDocument[] = [];
        for (const file of Array.from(files)) {
          const bytes = await file.arrayBuffer(); const hashBuffer = await crypto.subtle.digest("SHA-256", bytes); const sha256 = Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2,"0")).join("");
          const intentResponse = await fetch("/api/documents/intent", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({transactionId,originalName:file.name,mimeType:file.type,sizeBytes:file.size,sha256}) });
          const intent = await intentResponse.json(); if (!intentResponse.ok) throw new Error(intent.error ?? "مجوز بارگذاری دریافت نشد.");
          try {
            const upload = await fetch(intent.uploadUrl, { method:"PUT", headers:{"content-type":file.type}, body:file }); if (!upload.ok) throw new Error("ارسال فایل به فضای خصوصی انجام نشد.");
            const confirm = await fetch(`/api/documents/${intent.documentId}/confirm`, { method:"POST" }); const checked = await confirm.json(); if (!confirm.ok) throw new Error(checked.error ?? "تأیید فایل انجام نشد.");
          } catch (error) { await fetch(`/api/documents/${intent.documentId}/cancel`, {method:"POST"}).catch(()=>undefined); throw error; }
          added.push({id:intent.documentId,originalName:file.name,mimeType:file.type,sizeBytes:file.size,uploadedAt:new Date().toISOString()});
          if (intent.duplicates?.length) setDuplicates((current)=>[...current,`${file.name} با ${intent.duplicates.join("، ")} هم‌هش است.`]);
        }
        setDocuments((current)=>[...current,...added]); setMessage(`${added.length} فایل به تراکنش پیوست شد.`);
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "بارگذاری انجام نشد."); }
    finally { setBusy(false); if(input.current) input.current.value=""; }
  }
  return <div className="space-y-3"><input ref={input} type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(event)=>void onFiles(event.target.files)} /><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-sm font-bold">مدارک پیوست‌شده</div><p className="mt-1 text-xs text-muted-foreground">PDF، JPG، PNG و WebP · چند فایل را هم‌زمان انتخاب کنید.</p></div><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>input.current?.click()}>{busy?<LoaderCircle className="h-4 w-4 animate-spin"/>:<FilePlus2 className="h-4 w-4"/>}افزودن فایل</Button></div>
    {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
    {duplicates.map((item,index)=><div key={`${item}-${index}`} className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />فایل تکراری احتمالی: {item} فایل نگه داشته و به تراکنش پیوست شد.</div>)}
    {documents.length===0?<div className="flex min-h-24 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-[#fbfcfe] text-center"><Paperclip className="h-5 w-5 text-muted-foreground"/><p className="mt-2 text-sm font-semibold">مدرکی پیوست نشده است</p><p className="mt-1 text-xs text-muted-foreground">اصل فایل‌ها به‌صورت خصوصی نگهداری می‌شوند.</p></div>:<div className="space-y-2">{documents.map((doc)=><div key={doc.id} className="flex items-center gap-3 rounded-xl border border-border/80 px-3 py-2.5"><span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-primary"><FileText className="h-4 w-4"/></span><div className="min-w-0 flex-1"><a href={`/api/documents/${doc.id}/file`} className="block truncate text-sm font-semibold hover:text-primary">{doc.originalName}</a><div className="mt-1 text-[10px] text-muted-foreground">{doc.sizeBytes?`${new Intl.NumberFormat("fa-IR").format(doc.sizeBytes)} بایت · `:""}{new Intl.DateTimeFormat("fa-IR-u-ca-persian",{dateStyle:"medium"}).format(new Date(doc.uploadedAt))}</div></div><Badge tone="blue">خصوصی</Badge><a href={`/api/documents/${doc.id}/file`} download aria-label={`دانلود ${doc.originalName}`} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary"><Download className="h-4 w-4"/></a></div>)}</div>}
  </div>;
}
