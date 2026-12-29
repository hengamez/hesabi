"use client";
import { useActionState } from "react";
import { DatabaseZap } from "lucide-react";
import { seedLocalMockData } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MockDataButton() {
  const [state, action, pending] = useActionState(seedLocalMockData, {});
  return <div className="space-y-2"><form action={action}><Button type="submit" variant="outline" disabled={pending}><DatabaseZap className="h-4 w-4" />{pending ? "در حال آماده‌سازی…" : "آماده‌کردن مجموعه نمونه"}</Button></form>
    {state.message && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs leading-6 text-emerald-800">{state.message}</p>}
    {state.error && <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-900">{state.error}</p>}
  </div>;
}
