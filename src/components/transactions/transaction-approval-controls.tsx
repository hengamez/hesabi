"use client";
import { useActionState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { approveTransactionDraft, reopenApprovedTransaction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function TransactionApprovalControls({ id, approved }: { id: string; approved: boolean }) {
  const action = approved ? reopenApprovedTransaction : approveTransactionDraft;
  const [state, formAction, pending] = useActionState(action.bind(null, id), {});
  return <div className="space-y-2">
    <form action={formAction}>
      <Button type="submit" variant={approved ? "outline" : "default"} disabled={pending}>
        {approved ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
        {pending ? "در حال انجام…" : approved ? "بازگشت به پیش‌نویس" : "تأیید اطلاعات"}
      </Button>
    </form>
    {state.error && <p role="alert" className="max-w-lg rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-900">{state.error}</p>}
  </div>;
}
