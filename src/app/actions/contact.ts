"use server";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { localeOr } from "@/lib/api";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { clientIp, limit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email/send";
import { contactStaffEmail } from "@/lib/email/templates";
import type { FormState } from "./auth";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  topic: z.enum(["advice", "order", "other"]).optional(),
  orderNumber: z.string().trim().max(32).optional(),
  message: z.string().trim().min(10).max(5000),
});

/** Stores the message (Admin → Messages) and notifies the store by email when an address is configured. */
export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const raw = Object.fromEntries(["name", "email", "topic", "orderNumber", "message"].map((k) => [k, String(form.get(k) ?? "").trim()]));
  if (String(form.get("website") ?? "")) return { ok: true }; // honeypot: pretend success
  const parsed = schema.safeParse({ ...raw, topic: raw.topic || undefined, orderNumber: raw.orderNumber || undefined });
  if (!parsed.success) {
    const e = d.contact.errors as Record<string, string>;
    return { fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), e[String(i.path[0])] ?? d.checkout.errors.generic])), values: raw };
  }
  if (!limit(`contact:${await clientIp()}`, 5, 30 * 60_000)) return { error: d.account.tooMany, values: raw };
  const m = { ...parsed.data, topic: parsed.data.topic ?? null, orderNumber: parsed.data.orderNumber ?? null, locale };
  await db.insert(s.contactMessages).values(m).run();
  const staff = process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email;
  if (staff) await sendEmail({ to: staff, ...await contactStaffEmail(m), kind: "contact", replyTo: m.email });
  return { ok: true };
}
