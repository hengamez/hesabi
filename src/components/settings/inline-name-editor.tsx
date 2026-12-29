"use client";

import { useActionState } from "react";
import type { NameEditState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SaveAction = (previous: NameEditState, formData: FormData) => Promise<NameEditState>;
export function InlineNameEditor({ name, label, action, compact = false }: { name: string; label: string; action: SaveAction; compact?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  return <form action={formAction} className={`flex min-w-0 items-center gap-1.5 ${compact ? "flex-1" : "w-full"}`}>
    <Input name="name" defaultValue={name} aria-label={label} minLength={2} maxLength={100} className={`h-9 min-w-0 border-transparent bg-transparent shadow-none focus:border-input focus:bg-white ${compact ? "px-2 font-semibold" : "flex-1"}`} />
    <Button type="submit" size="sm" variant="ghost" disabled={pending} aria-label={`ذخیره ${label}`} className="h-9 px-2">{pending ? "ذخیره…" : "ذخیره"}</Button>
    {state.error && <span role="alert" className="absolute mt-16 rounded-lg bg-red-50 px-2 py-1 text-[10px] text-red-700">{state.error}</span>}
    {state.saved && !state.error && <span className="sr-only" role="status">ذخیره شد</span>}
  </form>;
}
