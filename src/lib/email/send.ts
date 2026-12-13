import "server-only";
import nodemailer from "nodemailer";
import { db, schema as s } from "@/lib/db";
import { site } from "@/config/site";
import { getSettings } from "@/lib/settings";

let transport: ReturnType<typeof nodemailer.createTransport> | null | undefined;

/** SMTP is used when a host is set and, if a user is given, its password too (a half-filled config only logs). */
export const smtpConfigured = () => !!process.env.SMTP_HOST && (!process.env.SMTP_USER || !!process.env.SMTP_PASSWORD);

function getTransport() {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST;
  // Google shows app passwords in groups of four ("abcd efgh ijkl mnop"); the spaces are not part of it.
  const pass = host === "smtp.gmail.com" ? process.env.SMTP_PASSWORD?.replace(/\s+/g, "") : process.env.SMTP_PASSWORD;
  transport = smtpConfigured()
    ? nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass } : undefined,
        // Fail fast instead of holding a checkout or booking request open when the mail server does not answer.
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : null;
  return transport;
}

/**
 * Send a transactional email. Every message is recorded in the outbox (visible in Admin → Emails);
 * without SMTP settings it is stored with status "logged" instead of being delivered.
 */
export async function sendEmail(msg: OutgoingEmail) {
  return (await deliverEmail(msg)).status;
}

type OutgoingEmail = { to: string; subject: string; html: string; text: string; kind: string; orderId?: number | null; secret?: string; replyTo?: string };

/** Like `sendEmail`, but also returns the mail server's error message (used by the admin's delivery check). */
export async function deliverEmail(msg: OutgoingEmail): Promise<{ status: "sent" | "logged" | "failed"; error: string | null }> {
  const t = getTransport();
  let status: "sent" | "logged" | "failed" = "logged";
  let error: string | null = null;
  if (t) {
    try {
      // Gmail and most providers only send "from" the signed-in mailbox, so default to it with the store's name.
      const from = process.env.MAIL_FROM || (process.env.SMTP_USER ? { name: site.name, address: process.env.SMTP_USER } : undefined);
      // Customers' replies go to the store's public address (staff emails set their own, e.g. the customer's).
      const replyTo = msg.replyTo || (await getSettings()).store.email || undefined;
      await t.sendMail({ from, replyTo, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
      status = "sent";
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : String(e);
      console.error("[email] send failed", error);
    }
  }
  // One-time secrets (reset links) are not kept in the outbox once really delivered.
  const scrub = (v: string) => (msg.secret && status === "sent" ? v.split(msg.secret).join("[redacted]") : v);
  await db.insert(s.emailOutbox).values({ to: msg.to, subject: msg.subject, html: scrub(msg.html), text: scrub(msg.text), kind: msg.kind, orderId: msg.orderId ?? null, status, error }).run();
  return { status, error };
}

/** Which mail settings this server has (names and non-secret values only, never the password). */
export async function emailSetup() {
  return {
    configured: smtpConfigured(),
    host: process.env.SMTP_HOST || null,
    port: process.env.SMTP_PORT || null,
    user: process.env.SMTP_USER || null,
    hasPassword: !!process.env.SMTP_PASSWORD,
    from: process.env.MAIL_FROM || process.env.SMTP_USER || null,
    notifyTo: process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email || null,
    notifyFromEnv: !!process.env.STORE_NOTIFICATIONS_EMAIL,
  };
}
