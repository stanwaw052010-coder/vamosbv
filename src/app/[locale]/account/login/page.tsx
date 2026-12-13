import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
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
  const sp = await searchParams;
  const next = safe(sp.next);
  const deleted = sp.deleted === "1";
  if (await getCurrentUser()) redirect(next ?? href("/account"));
  return (
    <AuthShell d={d} title={d.account.loginTitle} text={d.account.loginText}>
      {deleted && (
        <p role="status" className="mb-6 flex items-start gap-2.5 rounded-[8px] bg-court-100/60 px-4 py-3 text-sm text-court-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{d.account.deleted}</span>
        </p>
      )}
      <LoginForm next={next} />
    </AuthShell>
  );
}
