"use client";
import { useActionState } from "react";
import { adminLogin } from "@/app/admin/actions/auth";
import { Button } from "@/components/ui/Button";

export function AdminLoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(adminLogin, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      {state?.error && <p role="alert" className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">{state.error}</p>}
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Email</span>
        <input name="email" type="email" autoComplete="username" required className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
