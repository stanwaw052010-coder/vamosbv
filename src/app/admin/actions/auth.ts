"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth/session";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { clearLimit, clientIp, limit } from "@/lib/rate-limit";
import { randomBytes } from "node:crypto";

const DUMMY = hashPassword(randomBytes(12).toString("hex"));

export async function adminLogin(_: { error?: string } | null, form: FormData) {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  const password = String(form.get("password") ?? "");
  if (!email.success || !password) return { error: "Enter your email and password." };
  if (!limit(`admin-login:${await clientIp()}`, 10, 15 * 60_000) || !limit(`admin-login:${email.data}`, 6, 15 * 60_000))
    return { error: "Too many attempts. Wait a few minutes and try again." };
  const user = await db.select().from(s.users).where(eq(s.users.email, email.data)).get();
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY) && !!user;
  if (!ok || !user) return { error: "Email or password is incorrect." };
  if (user.role !== "admin" && user.role !== "staff") return { error: "This account has no access to the admin." };
  clearLimit(`admin-login:${email.data}`);
  await createSession(user.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function adminLogout() {
  await destroySession();
  redirect("/admin/login");
}
