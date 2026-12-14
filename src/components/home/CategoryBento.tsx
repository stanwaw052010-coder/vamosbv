import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CategoryNode } from "@/lib/catalog/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { fmt, plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { cn } from "@/lib/cn";
import { categoryPhoto } from "@/lib/catalog/category-photos";

const LAYOUT: Record<string, string> = {
  rackets: "col-span-2 row-span-2 lg:col-span-6",
  shoes: "lg:col-span-3",
  apparel: "lg:col-span-3",
  balls: "lg:col-span-3",
  "strings-grips": "lg:col-span-3",
  bags: "lg:col-span-4",
  accessories: "lg:col-span-4",
  // Spans both columns on phones so the odd tile count leaves no gap.
  junior: "col-span-2 lg:col-span-4",
};

export function CategoryBento({ categories, d, locale }: { categories: CategoryNode[]; d: Dictionary; locale: Locale }) {
  const order = ["rackets", "strings-grips", "shoes", "accessories", "apparel", "balls", "bags", "junior"];
  const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : 99);
  const sorted = [...categories].sort((a, b) => rank(a.slug) - rank(b.slug));
  // With only a few categories shown (rackets and strings), the tiles share two tall rows.
  const few = sorted.length <= 3;
  // Four (rackets, strings, shoes, accessories): rackets tall on the left, two small tiles and a wide one beside it.
  const layout = (slug: string, i: number) =>
    few
      ? slug === "rackets"
        ? "col-span-2 row-span-2 lg:col-span-7"
        : cn("col-span-2 lg:col-span-5", sorted.length === 2 && "lg:row-span-2")
      : sorted.length === 4
        ? slug === "rackets"
          ? "col-span-2 row-span-2 lg:col-span-6"
          : i === 3
            ? "col-span-2 lg:col-span-6"
            : "lg:col-span-3"
        : (LAYOUT[slug] ?? "lg:col-span-3");
  return (
    <section className="container-x py-16 sm:py-24">
      <SectionHeading
        index="01"
        eyebrow={d.home.categoriesEyebrow}
        title={d.home.categoriesTitle}
        action={
          <Link href={lp(locale, "/shop")} className="link-underline text-sm font-medium">
            {d.nav.allProducts}
          </Link>
        }
      />
      <div className="mt-12 grid auto-rows-[minmax(13rem,1fr)] grid-cols-2 gap-3 sm:auto-rows-[17rem] sm:gap-4 lg:grid-cols-12 lg:auto-rows-[19rem]">
        {sorted.map((c, i) => {
          const big = c.slug === "rackets";
          const img = c.image || categoryPhoto(c.slug, "tile") || (c.artUrl ? c.artUrl.replace("/1.svg", big ? "/2.svg" : "/1.svg") : null);
          return (
            <Reveal key={c.slug} delay={(i % 4) * 0.06} className={cn(layout(c.slug, i), "min-h-0")}>
              <Link
                href={lp(locale, `/shop/${c.slug}`)}
                className={cn("group relative flex h-full flex-col justify-end overflow-hidden rounded-[8px] p-5 sm:p-6", big ? "bg-court-900 text-chalk" : "bg-sand text-ink")}
              >
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={img}
                    alt=""
                    loading="lazy"
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover transition-transform duration-[1.6s] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]",
                      big ? "object-[50%_35%]" : "object-[50%_40%]",
                    )}
                  />
                )}
                <span className={cn("absolute inset-x-0 bottom-0 h-2/3", big ? "bg-gradient-to-t from-court-950/85 via-court-950/30 to-transparent" : "bg-gradient-to-t from-sand/95 via-sand/40 to-transparent")} />
                <span className="relative flex items-end justify-between gap-3">
                  <span>
                    <span className={cn("t-label block", big ? "text-optic" : "text-ink-mute")}>{plural(locale, c.productCount, d.catalog.results, { n: c.productCount })}</span>
                    <span className={cn("mt-1.5 block font-medium tracking-[-0.025em]", big ? "text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]" : "text-xl sm:text-2xl")}>{c.name}</span>
                    {big && c.description && <span className="mt-3 hidden max-w-sm text-sm text-chalk/70 sm:block">{c.description}</span>}
                  </span>
                  <span
                    className={cn(
                      "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-500 group-hover:rotate-45",
                      big ? "bg-optic text-court-950" : "bg-paper text-ink group-hover:bg-court-900 group-hover:text-chalk",
                    )}
                    aria-hidden
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </span>
                <span className="sr-only">{fmt(d.nav.shopCategory, { name: c.name })}</span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
