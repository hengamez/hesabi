import * as React from "react";
import { cn } from "@/lib/utils";
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "outline" | "ghost" | "soft"; size?: "default" | "sm" | "icon" };
export function Button({ className, variant = "default", size = "default", ...props }: Props) {
  return <button className={cn("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50", variant === "default" && "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90", variant === "outline" && "border border-border bg-white text-foreground hover:bg-muted", variant === "ghost" && "text-muted-foreground hover:bg-muted hover:text-foreground", variant === "soft" && "bg-primary/10 text-primary hover:bg-primary/15", size === "default" && "h-11 px-5", size === "sm" && "h-10 px-4 text-xs", size === "icon" && "h-10 w-10", className)} {...props} />;
}
