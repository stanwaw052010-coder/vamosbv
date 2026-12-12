import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/AuthShell";
import { LoginForm } from "@/components/account/forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/login">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.login, robots: { index: false } };
}

const safe = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : undefined);

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/account/login">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const next = safe((await searchParams).next);
  if (await getCurrentUser()) redirect(next ?? href("/account"));
  return (
    <AuthShell d={d} title={d.account.loginTitle} text={d.account.loginText}>
      <LoginForm next={next} />
    </AuthShell>
  );
}
