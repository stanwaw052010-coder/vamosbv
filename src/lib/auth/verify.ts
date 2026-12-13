import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema as s, type DB } from "@/lib/db";
import { site } from "@/config/site";
import { localeOr } from "@/lib/api";
import { sendEmail } from "@/lib/email/send";
import { verifyEmailEmail } from "@/lib/email/templates";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
/** How long a confirmation link stays valid. */
export const VERIFY_TTL_MS = 48 * 3600_000;

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/** Email a one-time confirmation link for the account's current address. */
export async function sendVerificationEmail(user: { id: number; email: string; name: string; locale: string }) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(s.emailVerifications).values({ id: sha(token), userId: user.id, email: user.email, expiresAt: new Date(Date.now() + VERIFY_TTL_MS) }).run();
  const locale = localeOr(user.locale);
  // The link goes through an API route that confirms and then redirects to the localized result page.
  const url = `${site.url}/api/account/verify?token=${token}&locale=${locale}`;
  return sendEmail({ to: user.email, ...await verifyEmailEmail(locale, user.name, url), kind: "verify_email", secret: token });
}

/**
 * Mark the address as confirmed and attach guest orders and stringing bookings placed with it.
 * Only call this once the person has proven they read mail at that address.
 */
export async function markEmailVerified(tx: Tx | DB, user: { id: number; email: string }) {
  const now = new Date();
  await tx.update(s.users).set({ emailVerifiedAt: now, updatedAt: now }).where(and(eq(s.users.id, user.id), isNull(s.users.emailVerifiedAt))).run();
  await tx.update(s.emailVerifications).set({ usedAt: now }).where(and(eq(s.emailVerifications.userId, user.id), isNull(s.emailVerifications.usedAt))).run();
  await tx.update(s.orders).set({ userId: user.id }).where(and(eq(s.orders.email, user.email), isNull(s.orders.userId))).run();
  await tx.update(s.stringingJobs).set({ userId: user.id }).where(and(eq(s.stringingJobs.email, user.email), isNull(s.stringingJobs.userId))).run();
}

/** Redeem a confirmation link. A link that was already used counts as done while the address is still confirmed. */
export async function confirmEmail(token: string): Promise<"done" | "invalid"> {
  if (!token || token.length > 100) return "invalid";
  const row = await db.select().from(s.emailVerifications).where(eq(s.emailVerifications.id, sha(token))).get();
  if (!row) return "invalid";
  const user = await db.select({ id: s.users.id, email: s.users.email, verifiedAt: s.users.emailVerifiedAt }).from(s.users).where(eq(s.users.id, row.userId)).get();
  // The link only confirms the address it was sent to.
  if (!user || user.email !== row.email) return "invalid";
  if (row.usedAt) return user.verifiedAt ? "done" : "invalid";
  const live = await db
    .select({ id: s.emailVerifications.id })
    .from(s.emailVerifications)
    .where(and(eq(s.emailVerifications.id, row.id), isNull(s.emailVerifications.usedAt), gt(s.emailVerifications.expiresAt, new Date())))
    .get();
  if (!live) return "invalid";
  await db.transaction((tx) => markEmailVerified(tx, user));
  return "done";
}
