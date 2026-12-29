import Link from "next/link";

export function HesabiBrand({ compact = false, centered = false, studioName = "YouX Studio" }: { compact?: boolean; centered?: boolean; studioName?: string }) {
  return <Link href="/" aria-label={`حسابی، مدیریت مالی ${studioName}`} className={`inline-flex items-center gap-3 ${centered ? "justify-center" : ""}`}>
    <svg aria-hidden="true" viewBox="0 0 48 48" className={compact ? "h-10 w-10 shrink-0" : "h-12 w-12 shrink-0"}>
      <rect width="48" height="48" rx="16" fill="hsl(211 100% 45%)" />
      <path d="M15 13.5h13a5.5 5.5 0 0 1 0 11H15v10" fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
      <path d="m23 31 3.5 3.5 7-8" fill="none" stroke="#b9e3ff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.2" />
    </svg>
    <span className="min-w-0">
      <span className={`block font-extrabold tracking-tight ${compact ? "text-sm" : "text-lg"}`}>حسابی</span>
      <span className="mt-0.5 block text-[11px] text-muted-foreground">مدیریت مالی {studioName}</span>
    </span>
  </Link>;
}
