"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { batch, db, schema as s } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, SESSION_COOKIE } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { localeOr } from "@/lib/api";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { lp } from "@/lib/i18n/paths";
import { clearLimit, clientIp, limit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email/send";
import { passwordResetEmail } from "@/lib/email/templates";
import { markEmailVerified, sendVerificationEmail } from "@/lib/auth/verify";
import { shippingCountries, site } from "@/config/site";
import { cookies } from "next/headers";

export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string>; values?: Record<string, string> } | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const email = z.string().trim().toLowerCase().email().max(200);
const password = z.string().min(8).max(200);
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
// Compared against when the email is unknown, so response time doesn't reveal which accounts exist.
const DUMMY_HASH = hashPassword(randomBytes(12).toString("hex"));

/** Only same-site relative paths are accepted as a post-login destination. */
function safeNext(next: string, locale: string) {
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : lp(localeOr(locale), "/account");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const mail = email.safeParse(form.get("email"));
  const pw = str(form, "password");
  const values = { email: str(form, "email") };
  if (!mail.success || !pw) return { error: d.account.invalid, values };
  const ip = await clientIp();
  if (!limit(`login:${ip}`, 20, 15 * 60_000) || !limit(`login:${mail.data}`, 8, 15 * 60_000)) return { error: d.account.tooMany, values };
  const user = await db.select().from(s.users).where(eq(s.users.email, mail.data)).get();
  const ok = verifyPassword(pw, user?.passwordHash ?? DUMMY_HASH) && !!user;
  if (!ok || !user) return { error: d.account.invalid, values };
  clearLimit(`login:${mail.data}`);
  await createSession(user.id);
  redirect(safeNext(str(form, "next"), locale));
}

const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email, password });

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const values = { name: str(form, "name"), email: str(form, "email") };
  if (str(form, "company")) return { error: d.checkout.errors.generic, values }; // honeypot
  const parsed = registerSchema.safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) {
      const k = String(i.path[0]);
      fields[k] = k === "name" ? d.account.nameError : k === "email" ? d.checkout.errors.email : d.account.passwordError;
    }
    return { fields, values };
  }
  if (!limit(`register:${await clientIp()}`, 10, 60 * 60_000)) return { error: d.account.tooMany, values };
  const exists = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, parsed.data.email)).get();
  if (exists) return { fields: { email: d.account.exists }, values };
  const user = await db
    .insert(s.users)
    .values({ email: parsed.data.email, name: parsed.data.name, passwordHash: hashPassword(parsed.data.password), locale, role: "customer" })
    .returning({ id: s.users.id, email: s.users.email, name: s.users.name, locale: s.users.locale })
    .get();
  // Earlier guest orders with this email are attached only once the address is confirmed:
  // otherwise anyone could register someone else's email and read their orders.
  await sendVerificationEmail(user);
  await createSession(user.id);
  const next = str(form, "next");
  redirect(next ? safeNext(next, locale) : `${lp(locale, "/account")}?welcome=1`);
}

export async function resendVerification(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const user = await requireUser();
  if (user.emailVerifiedAt) return { ok: true };
  if (!limit(`verify-send:${user.id}`, 3, 60 * 60_000) || !limit(`verify-send:${await clientIp()}`, 10, 60 * 60_000)) return { error: d.account.tooMany };
  await sendVerificationEmail(user);
  return { ok: true };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const user = await requireUser();
  if (user.role !== "customer") return { error: d.account.deleteStaff };
  if (!limit(`delete:${user.id}`, 5, 15 * 60_000)) return { error: d.account.tooMany };
  const row = await db.select({ hash: s.users.passwordHash }).from(s.users).where(eq(s.users.id, user.id)).get();
  if (!row || !verifyPassword(str(form, "password"), row.hash)) return { fields: { password: d.account.wrongPassword } };
  if (form.get("confirm") !== "on") return { fields: { confirm: d.account.deleteConfirmError } };
  // Sessions, addresses, wishlist and pending links go with the user; orders, stringing bookings and
  // reviews stay for the store's records, unlinked. Spelled out (the schema's ON DELETE rules say the
  // same) so it holds whether or not the database host enforces foreign keys.
  await batch([
    db.delete(s.sessions).where(eq(s.sessions.userId, user.id)),
    db.delete(s.passwordResets).where(eq(s.passwordResets.userId, user.id)),
    db.delete(s.emailVerifications).where(eq(s.emailVerifications.userId, user.id)),
    db.delete(s.addresses).where(eq(s.addresses.userId, user.id)),
    db.delete(s.wishlistItems).where(eq(s.wishlistItems.userId, user.id)),
    db.update(s.reviews).set({ userId: null }).where(eq(s.reviews.userId, user.id)),
    db.update(s.orders).set({ userId: null }).where(eq(s.orders.userId, user.id)),
    db.update(s.stringingJobs).set({ userId: null }).where(eq(s.stringingJobs.userId, user.id)),
    db.delete(s.users).where(eq(s.users.id, user.id)),
  ]);
  (await cookies()).delete(SESSION_COOKIE);
  redirect(`${lp(locale, "/account/login")}?deleted=1`);
}

export async function logout(form: FormData) {
  const locale = localeOr(form.get("locale"));
  await destroySession();
  redirect(lp(locale, "/"));
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return user;
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const user = await requireUser();
  const name = str(form, "name");
  const phone = str(form, "phone");
  const values = { name, phone };
  if (name.length < 2 || name.length > 80) return { fields: { name: d.account.nameError }, values };
  if (phone && !/^[+()\d\s./-]{6,24}$/.test(phone)) return { fields: { phone: d.checkout.errors.phone }, values };
  await db.update(s.users).set({ name, phone: phone || null, locale, updatedAt: new Date() }).where(eq(s.users.id, user.id)).run();
  revalidatePath(`/${locale}/account`, "layout");
  return { ok: true, values };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const user = await requireUser();
  if (!limit(`pw:${user.id}`, 6, 15 * 60_000)) return { error: d.account.tooMany };
  const row = await db.select({ hash: s.users.passwordHash }).from(s.users).where(eq(s.users.id, user.id)).get();
  if (!row || !verifyPassword(str(form, "current"), row.hash)) return { fields: { current: d.account.wrongPassword } };
  const next = password.safeParse(form.get("password"));
  if (!next.success) return { fields: { password: d.account.passwordError } };
  await db.update(s.users).set({ passwordHash: hashPassword(next.data), updatedAt: new Date() }).where(eq(s.users.id, user.id)).run();
  // Sign out every other device.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await db.delete(s.sessions).where(and(eq(s.sessions.userId, user.id), ne(s.sessions.id, sha(token)))).run();
  return { ok: true };
}

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional(),
  postalCode: z.string().trim().min(2).max(12),
  city: z.string().trim().min(1).max(80),
  country: z.enum(shippingCountries),
  phone: z.string().trim().max(24).optional(),
});

export async function saveAddress(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const user = await requireUser();
  const raw = Object.fromEntries(["fullName", "line1", "line2", "postalCode", "city", "country", "phone"].map((k) => [k, str(form, k)]));
  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = d.checkout.errors as Record<string, string>;
    return { fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), msg[String(i.path[0])] ?? msg.generic])), values: raw };
  }
  const a = { ...parsed.data, line2: parsed.data.line2 || null, phone: parsed.data.phone || null };
  const current = await db.select({ id: s.addresses.id }).from(s.addresses).where(and(eq(s.addresses.userId, user.id), eq(s.addresses.isDefault, true))).get();
  if (current) await db.update(s.addresses).set({ ...a, updatedAt: new Date() }).where(eq(s.addresses.id, current.id)).run();
  else await db.insert(s.addresses).values({ ...a, userId: user.id, isDefault: true }).run();
  return { ok: true, values: raw };
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const mail = email.safeParse(form.get("email"));
  if (!mail.success) return { fields: { email: d.checkout.errors.email }, values: { email: str(form, "email") } };
  if (!limit(`reset:${await clientIp()}`, 5, 15 * 60_000) || !limit(`reset:${mail.data}`, 3, 60 * 60_000)) return { error: d.account.tooMany };
  const user = await db.select().from(s.users).where(eq(s.users.email, mail.data)).get();
  if (user) {
    const token = randomBytes(32).toString("base64url");
    await db.insert(s.passwordResets).values({ id: sha(token), userId: user.id, expiresAt: new Date(Date.now() + 3600_000) }).run();
    const userLocale = localeOr(user.locale);
    const url = `${site.url}${lp(userLocale, "/account/reset")}?token=${token}`;
    const m = await passwordResetEmail(userLocale, user.name, url);
    await sendEmail({ to: user.email, ...m, kind: "password_reset", secret: token });
  }
  // Same answer whether or not the account exists.
  return { ok: true };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOr(form.get("locale"));
  const d = getDictionary(locale);
  const token = str(form, "token");
  const next = password.safeParse(form.get("password"));
  if (!next.success) return { fields: { password: d.account.passwordError } };
  const row = await db
    .select()
    .from(s.passwordResets)
    .where(and(eq(s.passwordResets.id, sha(token)), isNull(s.passwordResets.usedAt), gt(s.passwordResets.expiresAt, new Date())))
    .get();
  if (!row) return { error: d.account.resetInvalid };
  const user = await db.select({ id: s.users.id, email: s.users.email }).from(s.users).where(eq(s.users.id, row.userId)).get();
  if (!user) return { error: d.account.resetInvalid };
  await db.transaction(async (tx) => {
    await tx.update(s.users).set({ passwordHash: hashPassword(next.data), updatedAt: new Date() }).where(eq(s.users.id, row.userId)).run();
    await tx.update(s.passwordResets).set({ usedAt: new Date() }).where(eq(s.passwordResets.userId, row.userId)).run();
    await tx.delete(s.sessions).where(eq(s.sessions.userId, row.userId)).run();
    // The reset link arrived by email, so the address is proven as well.
    await markEmailVerified(tx, user);
  });
  return { ok: true };
}
