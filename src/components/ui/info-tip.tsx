"use client";

import { useState } from "react";
import { CircleHelp } from "lucide-react";

export function InfoTip({ label = "توضیحات بیشتر", children }: { label?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <span className="relative inline-flex align-middle">
    <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((current) => !current)} className="inline-grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <CircleHelp className="h-4 w-4" />
    </button>
    {open && <span role="note" className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-border bg-white p-3 text-xs font-normal leading-6 text-foreground shadow-lg">{children}</span>}
  </span>;
}
