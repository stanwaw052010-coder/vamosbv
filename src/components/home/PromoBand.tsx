import Link from "next/link";
import type { ProductSummary } from "@/lib/catalog/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { money } from "@/lib/i18n/format";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";

export function PromoBand({ d, locale, products }: { d: Dictionary; locale: Locale; products: ProductSummary[] }) {
  if (!products.length) return null;
  const best = Math.max(...products.map((p) => Math.round((1 - p.price / (p.compareAtPrice ?? p.price)) * 100)));
  return (
    <section className="container-x py-10 sm:py-16">
      <div className="relative isolate overflow-hidden rounded-[12px] bg-clay text-chalk">
        <div className="grain absolute inset-0 -z-10 opacity-70" aria-hidden />
        <svg aria-hidden viewBox="0 0 800 400" preserveAspectRatio="none" className="absolute inset-0 -z-10 h-full w-full opacity-30">
          <path d="M 0 60 L 800 60 M 0 340 L 800 340 M 560 0 L 560 400" stroke="#f6efe4" strokeWidth="3" fill="none" />
        </svg>
        <div className="grid items-center gap-10 p-7 sm:p-12 lg:grid-cols-12 lg:p-16">
          <div className="lg:col-span-5">
            <p className="t-eyebrow text-chalk/75">{d.home.promoEyebrow}</p>
            <p className="t-display mt-4 text-[clamp(4rem,10vw,8rem)] leading-[0.85]">−{best}%</p>
            <h2 className="mt-5 text-2xl font-medium tracking-[-0.02em] sm:text-3xl">{d.home.promoTitle}</h2>
            <p className="mt-3 max-w-sm text-chalk/80">{d.home.promoText}</p>
            <ButtonLink href={lp(locale, "/sale")} variant="light" className="mt-8" arrow>
              {d.home.promoCta}
            </ButtonLink>
          </div>
          <ul className="grid grid-cols-3 gap-3 lg:col-span-7">
            {products.slice(0, 3).map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.08}>
                <Link href={lp(locale, `/product/${p.slug}`)} className="group block">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-[6px] bg-clay-soft">
                    {p.images[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" />
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-chalk px-2 py-0.5 text-[0.6875rem] font-semibold text-clay-deep">
                      −{Math.round((1 - p.price / (p.compareAtPrice ?? p.price)) * 100)}%
                    </span>
                  </span>
                  <span className="mt-2.5 block truncate text-sm font-medium">{p.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-sm tabular">
                    {money(p.price, locale)}
                    <s className="text-chalk/60">{money(p.compareAtPrice ?? p.price, locale)}</s>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
