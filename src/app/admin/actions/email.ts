"use server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/session";
import { deliverEmail } from "@/lib/email/send";
import { testEmail } from "@/lib/email/templates";
import { limit } from "@/lib/rate-limit";

export type TestEmailState = { ok: boolean; to: string; message: string; error?: string; hint?: string } | null;

/** Turn the mail server's answer into a next step the store owner can act on. */
function hintFor(error: string) {
  if (/Application-specific password required|534/i.test(error)) return "Gmail needs an app password here, not the normal account password. Create one under Google Account → Security → App passwords and put it in SMTP_PASSWORD.";
  if (/Invalid login|535|Username and Password not accepted|BadCredentials|authentication failed/i.test(error))
    return "The mail server refused the sign-in. Check that SMTP_USER is the full address (vamos.bv@gmail.com) and that SMTP_PASSWORD is a current app password. If the app password was deleted, create a new one, save it in the hosting settings and redeploy.";
  if (/wrong version number|SSL routines|ssl3_get_record/i.test(error)) return "Port and encryption do not match. For Gmail use SMTP_PORT=465.";
  if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ESOCKET|ECONNECTION|Greeting never received|timeout/i.test(error)) return "The mail server could not be reached. For Gmail use SMTP_HOST=smtp.gmail.com and SMTP_PORT=465.";
  if (/sending limit|5\.4\.5|quota/i.test(error)) return "Gmail's daily sending limit was reached. It resets within 24 hours; for more volume use a sending service (Brevo, Postmark, Mailgun).";
  if (/5\.7\.0|Sender address rejected|not owned/i.test(error)) return "The mail server does not allow this sender. With Gmail, leave MAIL_FROM empty or use the same address as SMTP_USER.";
  return undefined;
}

export async function sendTestEmail(_prev: TestEmailState, form: FormData): Promise<TestEmailState> {
  const user = await requireStaff();
  const to = String(form.get("to") ?? "").trim();
  if (!z.email().safeParse(to).success) return { ok: false, to, message: "Enter a valid email address." };
  if (!limit(`test-email:${user.id}`, 6, 10 * 60_000)) return { ok: false, to, message: "Too many test emails. Try again in a few minutes." };
  const { status, error } = await deliverEmail({ to, ...await testEmail(user.name), kind: "test" });
  if (status === "sent") return { ok: true, to, message: `Sent to ${to}. Check the inbox and the Spam folder.` };
  if (status === "logged")
    return { ok: false, to, message: "Not sent: this server has no SMTP settings.", hint: "Add SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASSWORD in the hosting settings (on Vercel: Settings → Environment Variables, environment Production), then redeploy." };
  return { ok: false, to, message: "The email was not sent.", error: error ?? "Unknown error", hint: hintFor(error ?? "") };
}
