"use client";
import { useActionState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { sendTestEmail, type TestEmailState } from "@/app/admin/actions/email";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function TestEmailForm({ defaultTo }: { defaultTo: string }) {
  const [state, action, pending] = useActionState<TestEmailState, FormData>(sendTestEmail, null);
  return (
    <form action={action} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-0 flex-1 basis-64">
          <span className="mb-1.5 block text-sm font-medium">Отправить тестовое письмо на</span>
          <input name="to" type="email" required defaultValue={state?.to ?? defaultTo} placeholder="you@example.com" className="field" />
        </label>
        <Button type="submit" disabled={pending}>{pending ? "Отправляем…" : "Отправить тест"}</Button>
      </div>
      {state && (
        <div role={state.ok ? "status" : "alert"} className={cn("rounded-[8px] px-4 py-3 text-sm", state.ok ? "bg-court-100/70 text-court-800" : "bg-clay-soft text-clay-deep")}>
          <p className="flex items-center gap-2 font-medium">
            {state.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
            {state.message}
          </p>
          {state.error && <p className="mt-2 break-words font-mono text-xs">{state.error}</p>}
          {state.hint && <p className="mt-2">{state.hint}</p>}
        </div>
      )}
    </form>
  );
}
