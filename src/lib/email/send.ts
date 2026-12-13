import "server-only";
import nodemailer from "nodemailer";
import { db, schema as s } from "@/lib/db";
import { site } from "@/config/site";
import { getSettings } from "@/lib/settings";

let transport: ReturnType<typeof nodemailer.createTransport> | null | undefined;

/** A value pasted into the hosting settings, without surrounding spaces or quotes. */
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^(["'])(.*)\1$/s, "$2").trim();

/** The SMTP settings as used: cleaned up, with a Gmail app password's display spaces removed. */
function smtpEnv() {
  const host = clean(process.env.SMTP_HOST);
  const gmail = /(^|\.)(gmail|googlemail)\.com$/i.test(host);
  const password = clean(process.env.SMTP_PASSWORD);
  return {
    host,
    port: clean(process.env.SMTP_PORT),
    user: clean(process.env.SMTP_USER),
    // Google shows app passwords in groups of four ("abcd efgh ijkl mnop"); the spaces are not part of it.
    pass: gmail ? password.replace(/\s+/g, "") : password,
    gmail,
  };
}

/** SMTP is used when a host is set and, if a user is given, its password too (a half-filled config only logs). */
export const smtpConfigured = () => {
  const e = smtpEnv();
  return !!e.host && (!e.user || !!e.pass);
};

function getTransport() {
  if (transport !== undefined) return transport;
  const { host, port, user, pass } = smtpEnv();
  transport = smtpConfigured()
    ? nodemailer.createTransport({
        host,
        port: Number(port || 587),
        secure: Number(port) === 465,
        auth: user ? { user, pass } : undefined,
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
      const user = smtpEnv().user;
      const from = clean(process.env.MAIL_FROM) || (user ? { name: site.name, address: user } : undefined);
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
  const e = smtpEnv();
  // For Gmail, say whether the password has the shape of an app password (16 letters): the usual
  // mistake is the account's normal password. Only its length is shown, never the value.
  const passwordCheck = !e.gmail || !e.pass ? null
    : /^[a-z]{16}$/i.test(e.pass) ? { ok: true, note: "16 букв: похоже на пароль приложения Gmail" }
    : { ok: false, note: `${e.pass.length} символов: пароль приложения Gmail — ровно 16 букв, значит это, скорее всего, обычный пароль от почты или он введён с ошибкой` };
  return {
    configured: smtpConfigured(),
    host: e.host || null,
    port: e.port || null,
    user: e.user || null,
    hasPassword: !!e.pass,
    passwordCheck,
    from: clean(process.env.MAIL_FROM) || e.user || null,
    notifyTo: process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email || null,
    notifyFromEnv: !!process.env.STORE_NOTIFICATIONS_EMAIL,
  };
}
