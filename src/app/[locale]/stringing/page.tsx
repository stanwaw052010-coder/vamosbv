import { cn } from "@/lib/cn";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck2, Check, PackageOpen, Sparkles, Store } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/config";
import { alternates, absolute, jsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { stringOptions } from "@/lib/stringing/server";
import { profileOf } from "@/lib/stringing/finder";
import { formatAttrValue } from "@/lib/catalog/attributes";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { QuickBookTrigger } from "@/components/stringing/QuickBooking";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductImage } from "@/components/product/ProductImage";
import { Markdown } from "@/components/content/Markdown";
import { MachinePhoto, RatingBars } from "@/components/stringing/parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/stringing">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.stringing.title, description: d.stringing.metaDescription, alternates: alternates(locale, "/stringing") };
}

const STEP_ICONS = [CalendarCheck2, Store, Sparkles, PackageOpen];

export default async function StringingPage({ params }: PageProps<"/[locale]/stringing">) {
  const locale = await resolveLocale(params);
  const { d, href, money, fmt } = getI18n(locale);
  const t = d.stringing;
  const cfg = (await getSettings()).stringing;
  const strings = await stringOptions(locale);
  const cheapest = strings.filter((s) => s.available && !s.priceOnRequest).reduce<number | null>((m, s) => (m == null || s.price < m ? s.price : m), null);
  const turnaround = cfg.turnaround ? tr(cfg.turnaround, locale) : "";
  const instructions = cfg.instructions ? tr(cfg.instructions, locale) : "";

  const prices = [
    { label: t.labour, value: cfg.labour, note: cheapest != null ? fmt(t.stringFrom, { price: money(cheapest) }) : null },
    { label: t.labourOwn, value: cfg.ownStringLabour, note: null },
    cfg.express.enabled ? { label: t.express, value: cfg.express.price, note: cfg.express.turnaround ? tr(cfg.express.turnaround, locale) : null } : null,
    cfg.overgrip.enabled ? { label: t.overgrip, value: cfg.overgrip.price, note: null } : null,
    cfg.stencil.enabled ? { label: t.stencil, value: cfg.stencil.price, note: null } : null,
    cfg.returnByPost.enabled ? { label: t.returnPostPrice, value: cfg.returnByPost.price, note: null } : null,
  ].filter((x): x is { label: string; value: number; note: string | null } => !!x);

  const ratingLabels = d.finder.priorities;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "Service",
          name: t.title,
          serviceType: "Racket stringing",
          description: t.metaDescription,
          url: absolute(href("/stringing")),
          provider: { "@id": absolute("/#org") },
          areaServed: "BE",
        })}
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-court-900 text-chalk">
        <div className="grain absolute inset-0 -z-10 opacity-60" aria-hidden />
        <div className="container-x grid items-center gap-10 pb-16 pt-6 lg:grid-cols-12 lg:pb-24">
          <div className="lg:col-span-7">
            <Breadcrumbs items={[{ label: d.product.home, href: href("/") }, { label: t.title }]} tone="light" />
            <p className="t-eyebrow mt-12 text-optic">{t.eyebrow}</p>
            <h1 className="t-display mt-4 text-[clamp(2.8rem,7.5vw,6.2rem)] leading-[0.92]">
              {t.heroTitle}
              <br />
              <span className="text-optic">{t.heroAccent}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-chalk/80 sm:text-lg">{t.heroText}</p>
            {cfg.enabled ? (
              <>
                <div className="mt-9 flex flex-wrap gap-3">
                  <QuickBookTrigger>{t.book}</QuickBookTrigger>
                  <ButtonLink href={href("/stringing/book")} variant="outline-light" size="lg">
                    {t.fullBook}
                  </ButtonLink>
                </div>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-chalk/65">{t.choiceHint}</p>
                <Link href={href("/stringing/string-finder")} className="link-underline mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-optic">
                  {t.findString} <ArrowUpRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <div className="mt-9 max-w-xl rounded-[10px] bg-chalk/10 p-5">
                <p className="font-medium">{t.disabledTitle}</p>
                <p className="mt-1 text-sm text-chalk/75">{t.disabledText}</p>
                <ButtonLink href={href("/contact")} variant="light" size="sm" className="mt-4">
                  {d.nav.contact}
                </ButtonLink>
              </div>
            )}
          </div>
          <figure className="relative mx-auto w-full max-w-[20rem] lg:col-span-5 lg:max-w-[26rem]">
            <MachinePhoto alt={d.home.stringingMachine} eager />
            <figcaption className="t-label mt-5 text-center text-chalk/60">{d.home.stringingMachine}</figcaption>
          </figure>
        </div>
      </section>

      {/* How it works */}
      <section className="container-x py-16 sm:py-24" aria-labelledby="how">
        <SectionHeading eyebrow={t.eyebrow} title={<span id="how">{t.howTitle}</span>} />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((s, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <Reveal as="li" key={s.title} delay={i * 0.06} className="relative rounded-[12px] border border-line bg-paper p-6">
                <span className="t-display absolute right-5 top-4 text-[2.6rem] leading-none text-court-100">{i + 1}</span>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-court-900 text-optic">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <h3 className="mt-6 text-lg font-medium tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.text}</p>
              </Reveal>
            );
          })}
        </ol>
      </section>

      {/* The machine */}
      <section className="container-x pb-16 sm:pb-24" aria-labelledby="machine">
        <div className="grid items-center gap-10 overflow-hidden rounded-[14px] bg-sand/70 p-7 sm:p-12 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-6">
            {/* Close-up of the clamps and the control panel (the hero shows the whole machine). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/wilson-baiardo-l-detail.webp" alt={t.machineTitle} width={1120} height={500} loading="lazy" className="mx-auto h-auto w-full [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]" />
          </Reveal>
          <div className="lg:col-span-6">
            <p className="t-eyebrow text-court-600">{t.machineEyebrow}</p>
            <h2 id="machine" className="t-heading mt-3 text-[clamp(2rem,4vw,3rem)]">{t.machineTitle}</h2>
            <p className="mt-5 max-w-xl leading-relaxed text-ink-soft">{t.machineText}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.machineFeatures.map((f) => (
                <li key={f} className="flex gap-3 rounded-[10px] bg-paper p-4 text-sm leading-snug">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-court-900 text-optic">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Prices */}
      <section className="border-y border-line bg-paper" aria-labelledby="prices">
        <div className="container-x grid gap-10 py-16 sm:py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="prices" className="t-heading text-[clamp(2rem,4vw,3rem)]">{t.pricesTitle}</h2>
            {turnaround && (
              <p className="mt-5 text-ink-soft">
                <span className="font-medium text-ink">{t.turnaround}:</span> {turnaround}
              </p>
            )}
            {!cfg.confirmed && <p className="mt-5 rounded-[8px] bg-optic-soft px-4 py-3 text-sm text-court-900">{t.pricesPending}</p>}
          </div>
          <dl className="divide-y divide-line lg:col-span-8">
            {prices.map((p) => (
              <div key={p.label} className="flex items-baseline justify-between gap-6 py-4">
                <dt>
                  <span className="font-medium">{p.label}</span>
                  {p.note && <span className="mt-0.5 block text-sm text-ink-mute">{p.note}</span>}
                </dt>
                <dd className="shrink-0 text-right tabular">
                  <span className="text-lg font-medium">{money(p.value)}</span>
                  <span className="block text-xs text-ink-mute">{t.perRacket}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Strings */}
      {strings.length > 0 && (
        <section className="container-x py-16 sm:py-24" aria-labelledby="strings">
          <SectionHeading
            title={<span id="strings">{t.stringsTitle}</span>}
            action={
              <Link href={href("/stringing/string-finder")} className="link-underline inline-flex items-center gap-1.5 text-sm font-medium">
                {t.findString} <ArrowUpRight className="h-4 w-4" />
              </Link>
            }
          />
          <p className="mt-4 max-w-2xl text-ink-soft">{t.stringsText}</p>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
            {strings.slice(0, 12).map((s, i) => (
              <Reveal as="li" key={s.id} delay={(i % 4) * 0.05}>
                <Link href={href(`/product/${s.slug}`)} className="group block">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-[8px] bg-sand/60">
                    {s.image && <ProductImage src={s.image} alt={s.name} className="transition-transform duration-1000 group-hover:scale-[1.03]" sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw" />}
                    {!s.available && <span className="absolute left-2.5 top-2.5 rounded-full bg-paper px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft">{t.unavailable}</span>}
                  </span>
                  <span className="mt-3 block text-xs uppercase tracking-[0.14em] text-ink-mute">{s.brand}</span>
                  <span className="mt-1 block font-medium leading-snug">{s.name}</span>
                  <span className="mt-0.5 block text-sm text-ink-mute">{[s.material && formatAttrValue("material", s.material, locale), s.gauge && `${s.gauge} mm`, s.colorFamily && formatAttrValue("colorFamily", s.colorFamily, locale)].filter(Boolean).join(" · ")}</span>
                  <span className={cn("mt-1.5 block text-sm font-medium tabular", s.priceOnRequest && "text-court-700")}>{s.priceOnRequest ? t.perRacketOnRequest : fmt(t.perRacketPrice, { price: money(s.price) })}</span>
                  <RatingBars ratings={profileOf(s)} labels={ratingLabels} compact className="mt-3" />
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ + instructions */}
      <section className="border-t border-line" aria-labelledby="faq">
        <div className="container-x grid gap-10 py-16 sm:py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="faq" className="t-heading text-[clamp(2rem,4vw,3rem)]">{t.faqTitle}</h2>
          </div>
          <div className="lg:col-span-8">
            {instructions && (
              <div className="mb-8 rounded-[10px] bg-court-100/60 p-5 sm:p-6">
                <p className="mb-2 font-medium">{t.instructionsTitle}</p>
                <Markdown source={instructions} />
              </div>
            )}
            <div className="divide-y divide-line border-y border-line">
              {t.faq.map((f) => (
                <details key={f.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line-strong text-lg leading-none transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-5 pr-12 leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-20 sm:pb-28">
        <div className="relative isolate overflow-hidden rounded-[14px] bg-optic px-7 py-12 text-court-950 sm:px-12 sm:py-16">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h2 className="t-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.95]">{t.ctaTitle}</h2>
              <p className="mt-4 max-w-lg text-court-900/80">{t.ctaText}</p>
              <Link href={href("/racket-finder")} className="link-underline mt-6 inline-flex items-center gap-1.5 text-sm font-medium">
                {t.racketFinderLink} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            {cfg.enabled && (
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <QuickBookTrigger variant="primary">{t.book}</QuickBookTrigger>
                <ButtonLink href={href("/stringing/book")} variant="outline" size="lg">
                  {t.fullBook}
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
