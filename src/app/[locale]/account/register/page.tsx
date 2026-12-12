import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/AuthShell";
import { RegisterForm } from "@/components/account/forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/register">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.register, robots: { index: false } };
}

const safe = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : undefined);

export default async function RegisterPage({ params, searchParams }: PageProps<"/[locale]/account/register">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const next = safe((await searchParams).next);
  if (await getCurrentUser()) redirect(next ?? href("/account"));
  return (
    <AuthShell d={d} title={d.account.registerTitle} text={d.account.registerText}>
      <RegisterForm next={next} />
    </AuthShell>
  );
}
