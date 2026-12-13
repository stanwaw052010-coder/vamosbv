import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { site } from "@/config/site";
import { db, schema as s } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";

export const SESSION_COOKIE = "vamos_session";
const MAX_AGE_DAYS = 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MAX_AGE_DAYS * 86400000);
  await db.insert(s.sessions).values({ id: hash(token), userId, expiresAt }).run();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // HTTPS-only on a live https site (on Vercel also without NEXT_PUBLIC_SITE_URL, see config/site).
    secure: process.env.NODE_ENV === "production" && site.url.startsWith("https"),
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(s.sessions).where(eq(s.sessions.id, hash(token))).run();
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  role: "customer" | "staff" | "admin";
  locale: string;
  /** null until the customer opens the confirmation link sent to their email. */
  emailVerifiedAt: Date | null;
  createdAt: Date;
};

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await db
    .select({
      id: s.users.id,
      email: s.users.email,
      name: s.users.name,
      phone: s.users.phone,
      role: s.users.role,
      locale: s.users.locale,
      emailVerifiedAt: s.users.emailVerifiedAt,
      createdAt: s.users.createdAt,
    })
    .from(s.sessions)
    .innerJoin(s.users, eq(s.users.id, s.sessions.userId))
    .where(and(eq(s.sessions.id, hash(token)), gt(s.sessions.expiresAt, new Date())))
    .get();
  return row ?? null;
});

/**
 * Customer-area pages: send visitors without a session to the sign-in page, then back to `path`.
 * Each account page calls this itself: Next renders a layout and its page at the same time, so the
 * page must not rely on the layout's check (on a fresh server instance the session can be gone).
 */
export async function requireAccountUser(locale: Locale, path?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    // Without a path (the account layout), return to the page asked for: the proxy passes it in x-pathname.
    const asked = (await headers()).get("x-pathname") ?? "";
    const back = path ? lp(locale, path) : asked.startsWith(lp(locale, "/account")) ? asked : lp(locale, "/account");
    redirect(`${lp(locale, "/account/login")}?next=${encodeURIComponent(back)}`);
  }
  return user;
}

export async function requireStaff(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "staff")) redirect("/admin/login");
  return user;
}

export async function requireAdminRole(): Promise<SessionUser> {
  const user = await requireStaff();
  if (user.role !== "admin") redirect("/admin?denied=1");
  return user;
}
