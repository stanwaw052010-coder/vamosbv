import { redirect } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/i18n/format";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AccountNav } from "@/components/account/AccountNav";
import { VerifyBanner } from "@/components/account/forms";
import { smtpConfigured } from "@/lib/email/send";
import { site } from "@/config/site";

export default async function AccountLayout({ params, children }: LayoutProps<"/[locale]/account">) {
  const locale = await resolveLocale(params as Promise<{ locale: string }>);
  const { d, fmt, href } = getI18n(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`${href("/account/login")}?next=${encodeURIComponent(href("/account"))}`);
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="pb-24">
      <header className="container-x pb-10 pt-6">
        <Breadcrumbs items={[{ label: d.product.home, href: href("/") }, { label: d.account.title }]} />
        <div className="mt-10 flex items-center gap-5">
          <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-court-900 text-xl font-medium text-optic sm:h-20 sm:w-20 sm:text-2xl" aria-hidden>
            {initials}
          </span>
          <div>
            <h1 className="t-display text-[clamp(2rem,5vw,3.5rem)]">{fmt(d.account.hello, { name: user.name.split(" ")[0] })}</h1>
            <p className="mt-1 text-sm text-ink-mute">{fmt(d.account.memberSince, { date: formatDate(user.createdAt, locale) })}</p>
          </div>
        </div>
      </header>
      {/* grid-cols-1 (minmax(0,1fr)): the scrollable tab row must not widen the page on phones. */}
      <div className="container-x grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-3">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <AccountNav />
          </div>
        </div>
        <div className="min-w-0 space-y-8 lg:col-span-9">
          {!user.emailVerifiedAt && <VerifyBanner email={user.email} noMail={site.demoMode && !smtpConfigured()} />}
          <div>{children}</div>
        </div>
      </div>
    </div>
  );
}
