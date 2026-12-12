import "server-only";
import nodemailer from "nodemailer";
import { db, schema as s } from "@/lib/db";

let transport: ReturnType<typeof nodemailer.createTransport> | null | undefined;
function getTransport() {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST;
  transport = host
    ? nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
      })
    : null;
  return transport;
}

export const smtpConfigured = () => !!process.env.SMTP_HOST;

/**
 * Send a transactional email. Every message is recorded in the outbox (visible in Admin → Emails);
 * without SMTP settings it is stored with status "logged" instead of being delivered.
 */
export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; kind: string; orderId?: number | null; secret?: string }) {
  const t = getTransport();
  let status: "sent" | "logged" | "failed" = "logged";
  let error: string | null = null;
  if (t) {
    try {
      await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
      status = "sent";
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : String(e);
      console.error("[email] send failed", error);
    }
  }
  // One-time secrets (reset links) are not kept in the outbox once really delivered.
  const scrub = (v: string) => (msg.secret && status === "sent" ? v.split(msg.secret).join("[redacted]") : v);
  db.insert(s.emailOutbox).values({ to: msg.to, subject: msg.subject, html: scrub(msg.html), text: scrub(msg.text), kind: msg.kind, orderId: msg.orderId ?? null, status, error }).run();
  return status;
}
