"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { ROLE_LABEL } from "@/components/admin/ui";
import { db, schema as s } from "@/lib/db";
import { requireAdminRole, requireStaff } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { getSettings, saveSetting } from "@/lib/settings";
import { readLocalized, toCents } from "@/lib/admin/forms";
import { shippingCountries } from "@/config/site";

const done = (path: string, msg: string, error = false) => redirect(`${path}?${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);
const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);

export async function saveStoreInfo(form: FormData) {
  await requireAdminRole();
  const email = str(form, "email", 200);
  if (email && !z.string().email().safeParse(email).success) done("/admin/settings", "E-mail магазина указан неверно.", true);
  await saveSetting("store", {
    legalName: str(form, "legalName", 120),
    email,
    phone: str(form, "phone", 40),
    address: str(form, "address", 400),
    vatNumber: str(form, "vatNumber", 40),
    openingHours: str(form, "openingHours", 400),
    instagramHandle: str(form, "instagramHandle", 60).replace(/^@/, ""),
    facebookUrl: /^https:\/\//.test(str(form, "facebookUrl")) ? str(form, "facebookUrl") : "",
    about: readLocalized(form, "about"),
  });
  revalidatePath("/", "layout");
  done("/admin/settings", "Данные магазина сохранены.");
}

export async function saveShipping(form: FormData) {
  await requireAdminRole();
  const cfg = (await getSettings()).shipping;
  const threshold = str(form, "threshold");
  const freeShippingThreshold = threshold ? toCents(threshold) : null;
  if (threshold && freeShippingThreshold == null) done("/admin/settings", "Порог бесплатной доставки: введите сумму, например 100, или оставьте пустым.", true);
  const valid = new Set<string>(shippingCountries);
  const zones = cfg.zones.map((z) => ({
    ...z,
    name: str(form, `zone:${z.id}:name`, 60) || z.name,
    countries: str(form, `zone:${z.id}:countries`, 400).toUpperCase().split(/[\s,]+/).filter((c) => valid.has(c)),
  }));
  const seen = new Set<string>();
  for (const z of zones) for (const c of z.countries) {
    if (seen.has(c)) done("/admin/settings", `${c} указана больше чем в одной зоне.`, true);
    seen.add(c);
  }
  const methods = cfg.methods.map((m) => {
    const rates: Record<string, number | null> = {};
    for (const z of zones) {
      const v = str(form, `rate:${m.id}:${z.id}`);
      const c = v ? toCents(v) : null;
      if (v && c == null) done("/admin/settings", `Проверьте тариф: ${m.label.ru || m.label.en} / ${z.name}.`, true);
      rates[z.id] = c;
    }
    return {
      ...m,
      rates,
      enabled: form.get(`enabled:${m.id}`) === "on",
      freeEligible: form.get(`free:${m.id}`) === "on",
      label: readLocalized(form, `label:${m.id}`, 80) ?? m.label,
      eta: readLocalized(form, `eta:${m.id}`, 80) ?? m.eta,
    };
  });
  await saveSetting("shipping", { ...cfg, freeShippingThreshold, zones, methods, confirmed: form.get("confirmed") === "on" });
  revalidatePath("/", "layout");
  done("/admin/settings", "Доставка сохранена.");
}

export async function saveFestive(form: FormData) {
  await requireAdminRole();
  const mode = z.enum(["auto", "on", "off"]).safeParse(form.get("newYear"));
  if (!mode.success) done("/admin/settings", "Выберите режим новогоднего оформления.", true);
  await saveSetting("festive", { newYear: mode.data! });
  revalidatePath("/", "layout");
  done("/admin/settings", mode.data === "off" ? "Новогоднее оформление выключено." : mode.data === "on" ? "Новогоднее оформление включено." : "Новогоднее оформление: автоматически, с 1 декабря по 10 января.");
}

export async function savePolicies(form: FormData) {
  await requireAdminRole();
  await saveSetting("policies", { returns: readLocalized(form, "returns"), privacy: readLocalized(form, "privacy", 60000), terms: readLocalized(form, "terms", 60000) });
  revalidatePath("/", "layout");
  done("/admin/settings", "Правила сохранены.");
}

export async function setUserRole(form: FormData) {
  const me = await requireAdminRole();
  const id = Number(form.get("id"));
  const role = z.enum(["customer", "staff", "admin"]).parse(form.get("role"));
  if (id === me.id) done("/admin/users", "Нельзя менять свою собственную роль.", true);
  const admins = (await db.select({ n: count() }).from(s.users).where(eq(s.users.role, "admin")).get())!.n;
  const target = await db.select({ role: s.users.role }).from(s.users).where(eq(s.users.id, id)).get();
  if (target?.role === "admin" && role !== "admin" && admins <= 1) done("/admin/users", "Должен остаться хотя бы один администратор.", true);
  await db.update(s.users).set({ role, updatedAt: new Date() }).where(eq(s.users.id, id)).run();
  if (role === "customer") await db.delete(s.sessions).where(eq(s.sessions.userId, id)).run();
  done("/admin/users", `Роль изменена: ${ROLE_LABEL[role] ?? role}.`);
}

export async function createStaff(form: FormData) {
  await requireAdminRole();
  const parsed = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), password: z.string().min(10).max(200), role: z.enum(["staff", "admin"]) }).safeParse({
    name: form.get("name"),
    email: form.get("email"),
    password: form.get("password"),
    role: form.get("role"),
  });
  if (!parsed.success) done("/admin/users", "Введите имя, правильный e-mail и пароль не короче 10 символов.", true);
  const p = parsed.data!;
  if (await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, p.email)).get()) done("/admin/users", "Аккаунт с таким e-mail уже есть — просто смените ему роль.", true);
  await db.insert(s.users).values({ name: p.name, email: p.email, passwordHash: hashPassword(p.password), role: p.role, emailVerifiedAt: new Date() }).run();
  done("/admin/users", `Аккаунт создан (${ROLE_LABEL[p.role] ?? p.role}). Передайте пароль надёжным способом и попросите его сменить.`);
}

export async function changeOwnPassword(form: FormData) {
  const me = await requireStaff();
  const pw = String(form.get("password") ?? "");
  if (pw.length < 10) done("/admin/account", "Пароль должен быть не короче 10 символов.", true);
  await db.update(s.users).set({ passwordHash: hashPassword(pw), updatedAt: new Date() }).where(eq(s.users.id, me.id)).run();
  done("/admin/account", "Пароль изменён.");
}
