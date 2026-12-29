import * as React from "react";
import { cn } from "@/lib/utils";
export function Badge({ className, tone = "muted", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "muted" | "blue" | "amber" }) { return <span className={cn("inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold", tone === "muted" && "bg-muted text-muted-foreground", tone === "blue" && "bg-primary/10 text-primary", tone === "amber" && "bg-amber-50 text-amber-700", className)} {...props} />; }
