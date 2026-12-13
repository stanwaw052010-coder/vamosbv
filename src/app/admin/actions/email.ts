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
  if (!z.email().safeParse(to).success) return { ok: false, to, message: "Введите правильный e-mail." };
  if (!limit(`test-email:${user.id}`, 6, 10 * 60_000)) return { ok: false, to, message: "Слишком много тестовых писем. Попробуйте через несколько минут." };
  const { status, error } = await deliverEmail({ to, ...await testEmail(user.name), kind: "test" });
  if (status === "sent") return { ok: true, to, message: `Отправлено на ${to}. Проверьте «Входящие» и папку «Спам».` };
  if (status === "logged")
    return { ok: false, to, message: "Не отправлено: на сервере нет настроек SMTP.", hint: "Добавьте SMTP_HOST, SMTP_PORT, SMTP_USER и SMTP_PASSWORD в настройках хостинга (Vercel: Settings → Environment Variables, окружение Production) и сделайте Redeploy." };
  return { ok: false, to, message: "Письмо не отправлено.", error: error ?? "Неизвестная ошибка", hint: emailErrorHint(error ?? "") };
}
