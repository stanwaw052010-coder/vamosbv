import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Store, Truck, XCircle, Zap } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { getJobEvents, jobForViewer } from "@/lib/stringing/server";
import { STRINGING_FLOW, hasStringOnRequest, racketName, setupSummary } from "@/lib/stringing/shared";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function JobPage({ params, searchParams }: PageProps<"/[locale]/stringing/job/[number]">) {
  const locale = await resolveLocale(params);
  const { number } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : null;
  const user = await getCurrentUser();
  const job = await jobForViewer(number, token, user?.id ?? null);
  if (!job) notFound();
  const { d, fmt, money, href } = getI18n(locale);
  const t = d.stringing;
  // Internal staff notes (actor "note:…") are not shown to the customer.
  const events = (await getJobEvents(job.id)).filter((e) => !e.actor?.startsWith("note:"));
  const address = (await getSettings()).store.address.trim();
  const isNew = sp.new === "1";
  const cancelled = job.status === "cancelled";
  const reachedIdx = STRINGING_FLOW.indexOf(job.status);
  const date = (v: Date) => new Intl.DateTimeFormat(intlLocale[locale], { dateStyle: "medium", timeStyle: "short" }).format(v);
  const day = (v: string) => new Intl.DateTimeFormat(intlLocale[locale], { dateStyle: "long" }).format(new Date(`${v}T12:00:00`));
  const ready = job.status === "ready";
  const lineLabel = { labour: t.labourLine, string: t.stringLine, overgrip: t.overgripLine, stencil: t.stencilLine, express: t.expressLine };
  const Icon = cancelled ? XCircle : job.status === "completed" || ready ? CheckCircle2 : Clock;
  const repeatHref = `${href("/stringing/book")}?repeat=${job.number}${token ? `&t=${encodeURIComponent(token)}` : ""}`;

  return (
    <div className="pb-24">
      <header className="container-x pb-10 pt-12 sm:pt-16">
        <span className={cn("inline-flex h-14 w-14 items-center justify-center rounded-full", cancelled ? "bg-clay-soft text-clay" : ready || job.status === "completed" ? "bg-court-900 text-optic" : "bg-optic-soft text-court-800")}>
          <Icon className="h-7 w-7" strokeWidth={1.6} />
        </span>
        <p className="t-eyebrow mt-8 text-court-600">
          {t.number} {job.number}
        </p>
        <h1 className="t-display mt-3 text-[clamp(2.4rem,6vw,4.5rem)]">{isNew ? t.bookedTitle : ready ? (job.returnMethod === "post" ? t.readyPost : t.readyStore) : t.statuses[job.status]}</h1>
        {isNew && <p className="mt-4 max-w-2xl text-lg text-ink-soft">{fmt(t.bookedText, { email: job.email, number: job.number })}</p>}
      </header>

      <div className="container-x grid gap-10 lg:grid-cols-12">
        <div className="min-w-0 space-y-10 lg:col-span-8">
          {/* Progress */}
          <section aria-label={t.history} className="rounded-[12px] border border-line bg-paper p-5 sm:p-7">
            {cancelled ? (
              <p className="font-medium text-clay-deep">{t.statuses.cancelled}</p>
            ) : (
              <ol className="grid grid-cols-5 gap-2">
                {STRINGING_FLOW.map((s, i) => {
                  const done = i <= reachedIdx;
                  return (
                    <li key={s} className="min-w-0">
                      <span className={cn("block h-1.5 rounded-full", done ? "bg-court-700" : "bg-sand")} />
                      <span className={cn("mt-2.5 block truncate text-xs sm:text-sm", i === reachedIdx ? "font-medium text-ink" : done ? "text-ink-soft" : "text-ink-mute")}>{t.flow[s as keyof typeof t.flow]}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            {job.trackingNumber && (
              <p className="mt-5 text-sm">
                <span className="text-ink-mute">{t.tracking}:</span> <span className="font-medium tabular">{job.trackingNumber}</span>
              </p>
            )}
          </section>

          {/* Rackets */}
          <section>
            <h2 className="text-xl font-medium tracking-[-0.01em]">{t.yourRackets}</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {job.items.map((i, k) => (
                <li key={k} className="py-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {i.quantity > 1 && `${i.quantity} × `}
                        {racketName(i.racketBrand, i.racketModel)}
                      </p>
                      <p className="mt-1 text-sm text-ink-soft">{setupSummary(i, t.modeOwn, t.modeAdvice)}</p>
                      <p className="mt-1 text-sm text-ink-mute">
                        {[i.mode === "hybrid" && t.modeHybrid, i.preStretch && t.preStretch, i.overgrip && t.overgripExtra, i.stencil && t.stencilExtra].filter(Boolean).join(" · ")}
                      </p>
                      {i.notes && <p className="mt-2 whitespace-pre-wrap rounded-[8px] bg-sand/50 px-3 py-2 text-sm">{i.notes}</p>}
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium tabular">{money(i.unitPrice * i.quantity)}</p>
                      <ul className="mt-1 space-y-0.5 text-xs text-ink-mute">
                        {i.lines.map((l, j) => (
                          <li key={j} className="tabular">
                            {lineLabel[l.kind]} {l.onRequest ? t.onRequest : money(l.amount)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 text-sm">
              {job.returnShipping > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">{t.returnLine}</dt>
                  <dd className="tabular">{money(job.returnShipping)}</dd>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold">
                <dt>{t.total}</dt>
                <dd className="tabular">{money(job.total)}</dd>
              </div>
            </dl>
            {job.paymentStatus !== "paid" && hasStringOnRequest(job.items) && <p className="mt-2 text-sm font-medium text-court-700">{t.plusStringNote}</p>}
            <p className="mt-3 text-sm text-ink-mute">{job.paymentStatus === "paid" ? `${t.payment}: ${t.paid}` : t.payNote}</p>
          </section>

          {/* History */}
          <section>
            <h2 className="text-xl font-medium tracking-[-0.01em]">{t.history}</h2>
            <ol className="mt-4 space-y-3">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-court-600" />
                  <span>
                    <span className="font-medium">{t.statuses[e.status]}</span>
                    <span className="block text-ink-mute">{date(e.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-[12px] border border-line bg-paper p-5 text-sm sm:p-6">
            <p className="flex items-center gap-2 font-medium">
              {job.dropOff === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}
              {job.dropOff === "store" ? t.dropOffStore : t.dropOffPost}
            </p>
            <p className="mt-1.5 text-ink-soft">{job.dropOff === "store" ? (address ? fmt(t.dropOffStoreAt, { address }) : t.dropOffStoreTbc) : t.dropOffPostText}</p>
            {job.preferredDate && <p className="mt-1.5 text-ink-soft">{day(job.preferredDate)}</p>}
            <hr className="my-4 border-line" />
            <p className="flex items-center gap-2 font-medium">
              {job.returnMethod === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}
              {job.returnMethod === "store" ? t.returnStore : t.returnPost}
            </p>
            {job.returnAddress && (
              <p className="mt-1.5 text-ink-soft">
                {job.returnAddress.fullName}
                <br />
                {job.returnAddress.line1}
                {job.returnAddress.line2 ? `, ${job.returnAddress.line2}` : ""}
                <br />
                {job.returnAddress.postalCode} {job.returnAddress.city}
              </p>
            )}
            {job.express && (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-optic-soft px-3 py-1 text-xs font-medium text-court-900">
                <Zap className="h-3.5 w-3.5" /> {t.expressOption}
              </p>
            )}
            <hr className="my-4 border-line" />
            <p className="text-ink-mute">
              {t.created} {date(job.createdAt)}
            </p>
          </div>
          <ButtonLink href={repeatHref} variant="outline" className="w-full">
            {t.bookAgain}
          </ButtonLink>
        </aside>
      </div>
    </div>
  );
}
