import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { requireAccountUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/i18n/format";
import { jobsForUser } from "@/lib/stringing/server";
import { setupSummary, hasStringOnRequest, racketName } from "@/lib/stringing/shared";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/stringing">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.account.stringing, robots: { index: false } };
}

export default async function AccountStringingPage({ params }: PageProps<"/[locale]/account/stringing">) {
  const locale = await resolveLocale(params);
  const { d, href, money, plural } = getI18n(locale);
  const t = d.stringing;
  const user = await requireAccountUser(locale, "/account/stringing");
  const jobs = await jobsForUser(user.id);
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-medium">{d.account.stringing}</h2>
        {jobs.length > 0 && (
          <ButtonLink href={href("/stringing/book")} size="sm" variant="outline">
            {d.account.bookStringing}
          </ButtonLink>
        )}
      </div>
      <div className="mt-5">
        {jobs.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[10px] border border-line bg-paper">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={href(`/stringing/job/${j.number}`)} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-sand/40">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium tabular">{j.number}</span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", j.status === "ready" ? "bg-optic text-court-950" : j.status === "cancelled" ? "bg-clay-soft text-clay-deep" : j.status === "completed" ? "bg-sand text-ink-soft" : "bg-court-100 text-court-800")}>
                        {t.statuses[j.status]}
                      </span>
                    </p>
                    <p className="mt-1 truncate text-sm text-ink-soft">
                      {j.items.map((i) => `${racketName(i.racketBrand, i.racketModel)} — ${setupSummary(i, t.modeOwn, t.modeAdvice)}`).join(" · ")}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-mute">
                      {formatDate(j.createdAt, locale)} · {plural(j.rackets, t.racketsCount)}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-sm font-medium tabular">
                    {money(j.total)}
                    {j.paymentStatus !== "paid" && hasStringOnRequest(j.items) && <span className="block text-xs font-normal text-court-700">{t.plusStringShort}</span>}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-mute" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-[10px] border border-dashed border-line-strong p-10 text-center">
            <p className="text-ink-soft">{d.account.stringingEmpty}</p>
            <ButtonLink href={href("/stringing/book")} className="mt-6" arrow>
              {d.account.bookStringing}
            </ButtonLink>
          </div>
        )}
      </div>
    </section>
  );
}
