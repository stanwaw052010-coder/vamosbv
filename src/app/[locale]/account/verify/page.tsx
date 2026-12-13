import type { Metadata } from "next";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/AuthShell";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/verify">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.verifyTitle, robots: { index: false } };
}

/** Result of the link in the confirmation email (the link itself is handled by /api/account/verify). */
export default async function VerifyPage({ params, searchParams }: PageProps<"/[locale]/account/verify">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const done = (await searchParams).status === "done";
  const user = await getCurrentUser();
  const Icon = done ? CheckCircle2 : CircleAlert;
  return (
    <AuthShell d={d} title={done ? d.account.verifyDoneTitle : d.account.verifyInvalidTitle}>
      <p role="status" className={`flex items-start gap-3 rounded-[10px] px-5 py-4 ${done ? "bg-court-100/60 text-court-800" : "bg-clay-soft text-clay-deep"}`}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{done ? d.account.verifyDoneText : d.account.verifyInvalidText}</span>
      </p>
      <ButtonLink href={user ? href("/account") : `${href("/account/login")}?next=${encodeURIComponent(href("/account"))}`} size="lg" className="mt-8" arrow>
        {user ? d.account.title : d.account.login}
      </ButtonLink>
    </AuthShell>
  );
}
