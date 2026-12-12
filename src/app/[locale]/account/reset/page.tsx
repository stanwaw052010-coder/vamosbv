import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { AuthShell } from "@/components/account/AuthShell";
import { ResetForm, ResetRequestForm } from "@/components/account/forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/reset">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.resetTitle, robots: { index: false } };
}

export default async function ResetPage({ params, searchParams }: PageProps<"/[locale]/account/reset">) {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  const token = (await searchParams).token;
  if (typeof token === "string" && token.length > 20)
    return (
      <AuthShell d={d} title={d.account.resetNewTitle}>
        <ResetForm token={token} />
      </AuthShell>
    );
  return (
    <AuthShell d={d} title={d.account.resetTitle} text={d.account.resetText}>
      <ResetRequestForm />
    </AuthShell>
  );
}
