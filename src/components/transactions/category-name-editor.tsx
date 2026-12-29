"use client";
import { useActionState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { renameCategory } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CategoryNameEditor({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState(renameCategory.bind(null, id), {});
  return <form action={action} className="flex min-w-0 flex-1 items-center gap-1.5">
    <Input name="name" defaultValue={name} aria-label={`نام دسته ${name}`} minLength={2} maxLength={80} className="h-9 min-w-0 border-transparent bg-transparent px-2 font-semibold shadow-none focus:border-input focus:bg-white" />
    <Button type="submit" size="icon" variant="ghost" disabled={pending} aria-label={`ذخیره نام دسته ${name}`} title="ذخیره نام دسته">
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
    </Button>
    {state.error && <span role="alert" className="absolute mt-16 rounded-lg bg-red-50 px-2 py-1 text-[10px] text-red-700">{state.error}</span>}
    {state.saved && !state.error && <span className="sr-only" role="status">نام دسته ذخیره شد</span>}
  </form>;
}
