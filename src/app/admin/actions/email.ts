"use server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/session";
import { deliverEmail } from "@/lib/email/send";
import { testEmail } from "@/lib/email/templates";
import { limit } from "@/lib/rate-limit";
import { emailErrorHint } from "@/lib/email/hints";

export type TestEmailState = { ok: boolean; to: string; message: string; error?: string; hint?: string } | null;


export async function sendTestEmail(_prev: TestEmailState, form: FormData): Promise<TestEmailState> {
  const user = await requireStaff();
  const to = String(form.get("to") ?? "").trim();
  if (!z.email().safeParse(to).success) return { ok: false, to, message: "Enter a valid email address." };
  if (!limit(`test-email:${user.id}`, 6, 10 * 60_000)) return { ok: false, to, message: "Too many test emails. Try again in a few minutes." };
  const { status, error } = await deliverEmail({ to, ...await testEmail(user.name), kind: "test" });
  if (status === "sent") return { ok: true, to, message: `Sent to ${to}. Check the inbox and the Spam folder.` };
  if (status === "logged")
    return { ok: false, to, message: "Not sent: this server has no SMTP settings.", hint: "Add SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASSWORD in the hosting settings (on Vercel: Settings → Environment Variables, environment Production), then redeploy." };
  return { ok: false, to, message: "The email was not sent.", error: error ?? "Unknown error", hint: emailErrorHint(error ?? "") };
}
