import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import { lp } from "@/lib/i18n/paths";
import type { ProductSummary } from "@/lib/catalog/types";
import type { Festive } from "@/lib/festive";
import { Reveal } from "@/components/ui/Reveal";
import { QuickBookLink } from "@/components/stringing/QuickBooking";

/** Brands of a category, most products first: "Babolat, Wilson, HEAD and Yonex" style, joined per locale. */
function brandList(products: ProductSummary[], locale: Locale, max = 4) {
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
  const names = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([n]) => n);
  return names.length ? new Intl.ListFormat(locale, { type: "conjunction" }).format(names) : "";
}
const withBrands = (template: string, brands: string) => (brands ? fmt(template, { brands }) : template.replace(/^\{brands\}\.\s*/, ""));

/** Snowflakes drawn on the panel (static, decorative). */
function Flakes() {
  const spots = [
    [6, 18, 10], [14, 72, 6], [22, 34, 4], [31, 86, 8], [43, 12, 5], [52, 64, 3], [61, 26, 7], [70, 80, 4], [79, 14, 9], [88, 52, 5], [95, 88, 6], [36, 48, 3], [84, 30, 3],
  ];
  return (
    <svg className="absolute inset-0 -z-10 h-full w-full" aria-hidden>
      {spots.map(([x, y, r], i) => (
        <circle key={i} cx={`${x}%`} cy={`${y}%`} r={r / 2.2} fill="#f6f5ee" opacity={0.08 + (r / 10) * 0.14} />
      ))}
    </svg>
  );
}

const cta = "inline-flex items-center gap-1.5 font-medium text-optic after:absolute after:inset-0 after:content-['']";
const arrow = "h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5";

/** New Year home section: what to give a tennis player, with the store's own photos. */
export function GiftGuide({ d, locale, festive, products, stringing }: { d: Dictionary; locale: Locale; festive: NonNullable<Festive>; products: ProductSummary[]; stringing: boolean }) {
  const f = d.festive;
  const rackets = products.filter((p) => p.topCategorySlug === "rackets");
  const strings = products.filter((p) => p.topCategorySlug === "strings-grips");
  const cards = [
    rackets.length > 0 && { key: "racket", image: "/home/gift-racket.webp", pos: "50% 50%", href: "/shop/rackets", extra: { href: "/racket-finder", label: d.home.racketFinderCta }, ...f.gifts.racket, text: withBrands(f.gifts.racket.text, brandList(rackets, locale)) },
    strings.length > 0 && { key: "string", image: "/home/strings-reels.webp", pos: "50% 50%", href: "/shop/strings-grips", extra: { href: "/stringing/string-finder", label: d.nav.stringFinder }, ...f.gifts.string, text: withBrands(f.gifts.string.text, brandList(strings, locale)) },
    stringing && { key: "stringing", image: "/home/wilson-baiardo-l.webp", pos: "50% 50%", href: "/stringing/book", extra: null, ...f.gifts.stringing, plate: true },
  ].filter(Boolean) as { key: string; image: string; pos: string; href: string; extra: { href: string; label: string } | null; title: string; text: string; cta: string; plate?: boolean }[];
  if (!cards.length) return null;

  return (
    <section className="container-x pt-10 sm:pt-16" aria-labelledby="gifts-title">
      <div className="relative isolate overflow-hidden rounded-[14px] bg-court-900 px-5 py-10 text-chalk sm:px-10 sm:py-14 lg:px-14">
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(90%_70%_at_85%_0%,#35664c_0%,#1a3125_55%,#12241a_100%)]" aria-hidden />
        <Flakes />
        <div className="grain absolute inset-0 -z-10 opacity-50" aria-hidden />
        <Reveal className="max-w-2xl">
          <p className="t-eyebrow text-optic">{fmt(f.giftsEyebrow, { year: festive.year })}</p>
          <h2 id="gifts-title" className="t-display mt-4 text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.95]">{f.giftsTitle}</h2>
          <p className="mt-5 max-w-xl text-chalk/80">{f.giftsText}</p>
        </Reveal>
        <ul className={`mt-10 grid gap-4 sm:grid-cols-2 ${cards.length === 3 ? "lg:grid-cols-3" : ""}`}>
          {cards.map((c) => (
            <li key={c.key} className="group relative flex flex-col overflow-hidden rounded-[12px] bg-court-950/45 ring-1 ring-chalk/10 transition-colors hover:ring-optic/60">
              <div className={`relative aspect-[4/3] overflow-hidden ${c.plate ? "bg-[radial-gradient(circle_at_50%_45%,#fbfaf5_0%,#ebe8dc_70%)]" : "bg-court-800"}`}>
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(min-width: 1536px) 480px, (min-width: 1024px) 32vw, (min-width: 640px) 46vw, 92vw"
                  quality={90}
                  className={`${c.plate ? "object-contain p-6" : "object-cover"} transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]`}
                  style={{ objectPosition: c.pos }}
                />
                {/* A ribbon and bow across the photo: it is a gift. */}
                <svg viewBox="0 0 100 75" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                  <rect x="78" y="0" width="5" height="75" fill="#bf4f2a" opacity=".92" />
                </svg>
                <svg viewBox="0 0 48 32" className="pointer-events-none absolute left-[80.5%] top-2 h-9 w-auto -translate-x-1/2 drop-shadow-[0_2px_3px_rgb(18_36_26/0.35)]" aria-hidden>
                  <path d="M24 16 C 14 2, 2 4, 4 13 C 6 21, 17 20, 24 16 Z" fill="#bf4f2a" />
                  <path d="M24 16 C 34 2, 46 4, 44 13 C 42 21, 31 20, 24 16 Z" fill="#bf4f2a" />
                  <path d="M24 16 L 15 31 L 20 30 L 23 32 Z M24 16 L 33 31 L 28 30 L 25 32 Z" fill="#a2401f" />
                  <circle cx="24" cy="16" r="4.2" fill="#a2401f" />
                </svg>
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="text-xl font-medium">{c.title}</h3>
                <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-chalk/75">{c.text}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  {c.key === "stringing" ? (
                    // Opens the two-click booking right here.
                    <QuickBookLink className={cta}>
                      {c.cta}
                      <ArrowUpRight className={arrow} />
                    </QuickBookLink>
                  ) : (
                    <Link href={lp(locale, c.href)} className={cta}>
                      {c.cta}
                      <ArrowUpRight className={arrow} />
                    </Link>
                  )}
                  {c.extra && (
                    <Link href={lp(locale, c.extra.href)} className="relative z-10 text-chalk/70 underline decoration-chalk/30 underline-offset-4 transition-colors hover:text-chalk">
                      {c.extra.label}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-chalk/70">
          {f.help}{" "}
          <Link href={lp(locale, "/contact")} className="text-chalk underline decoration-optic underline-offset-4 hover:text-optic">
            {f.helpLink}
          </Link>
        </p>
      </div>
    </section>
  );
}
