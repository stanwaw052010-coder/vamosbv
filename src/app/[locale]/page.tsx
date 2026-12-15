import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getAllProducts, bestsellers, getBrands, getCategoryTree } from "@/lib/catalog/queries";
import { attrLabel, formatAttrValue } from "@/lib/catalog/attributes";
import { getPosts } from "@/lib/content/posts";
import { getSettings } from "@/lib/settings";
import { alternates, absolute, jsonLd } from "@/lib/seo";
import type { ProductSummary } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { Hero } from "@/components/home/Hero";
import { GiftGuide } from "@/components/home/GiftGuide";
import { festiveState } from "@/lib/festive";
import { Values } from "@/components/home/Values";
import { CategoryBento } from "@/components/home/CategoryBento";
import { ProductTabs } from "@/components/home/ProductTabs";
import { TechSpotlight, type SpotlightProduct } from "@/components/home/TechSpotlight";
import { Levels } from "@/components/home/Levels";
import { PromoBand } from "@/components/home/PromoBand";
import { Brands } from "@/components/home/Brands";
import { Journal } from "@/components/home/Journal";
import { Service } from "@/components/home/Service";
import { StringingBand } from "@/components/home/StringingBand";
import { activeProvider } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return { alternates: alternates(locale, "/") };
}

/** Use the transparent cut-out render for generated demo imagery, otherwise the uploaded photo. */
const view = (p: ProductSummary, n: number) => (p.images[0]?.startsWith("/demo/products/") ? `/demo/products/${p.slug}/${n}.svg` : (p.images[Math.min(n - 1, p.images.length - 1)] ?? ""));

/** Spotlight pictures composed for the store's own rackets: the racket cut out on court green, and a close-up. */
const SPOTLIGHT: Record<string, { image: string; detail: number }> = {
  "babolat-pure-drive-300": { image: "/home/spotlight-pure-drive.webp", detail: 3 },
};

/** The store's own products before demo ones, those in stock first; one per photo set first, so a row shows different models. */
function realFirst(list: ProductSummary[]) {
  const sorted = [...list].sort((a, b) => Number(a.isDemo) - Number(b.isDemo) || Number(b.stock > 0) - Number(a.stock > 0) || a.position - b.position);
  const seen = new Set<string>();
  const first = sorted.filter((p) => !seen.has(p.images[0] ?? p.slug) && !!seen.add(p.images[0] ?? p.slug));
  return [...first, ...sorted.filter((p) => !first.includes(p))];
}

const pick = (all: ProductSummary[], slugs: string[], fallback: (p: ProductSummary) => boolean) =>
  slugs.map((s) => all.find((p) => p.slug === s && p.stock > 0)).find(Boolean) ?? all.find(fallback) ?? null;

const pct = (v: number, min: number, max: number) => Math.max(6, Math.min(100, ((v - min) / (max - min)) * 100));

function spec(p: ProductSummary, key: string, locale: Locale) {
  const v = p.specs[key];
  return v == null ? null : { label: attrLabel(key, locale), value: formatAttrValue(key, v, locale) };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const all = await getAllProducts(locale);
  const rackets = all.filter((p) => p.topCategorySlug === "rackets");

  const techP = pick(rackets, [...Object.keys(SPOTLIGHT), "kinetik-velocity-98-tour", "aurelle-precision-98"], (p) => p.topCategorySlug === "rackets");
  const shot = techP ? SPOTLIGHT[techP.slug] : undefined;
  const tech: SpotlightProduct | null = techP
    ? {
        slug: techP.slug,
        name: techP.name,
        brand: techP.brand,
        image: shot?.image ?? view(techP, 2),
        detail: view(techP, shot?.detail ?? 3),
        specs: [
          ["headSize", 85, 120],
          ["weight", 250, 340],
          ["balance", 300, 360],
          ["stiffness", 55, 75],
        ]
          .map(([k, min, max]) => {
            const s = spec(techP, k as string, locale);
            const n = Number(techP.specs[k as string]);
            return s && Number.isFinite(n) ? { ...s, pct: pct(n, min as number, max as number) } : null;
          })
          .filter((x): x is SpotlightProduct["specs"][number] => !!x),
      }
    : null;

  // Once the store has its own products, the home page shows those rather than the demo catalogue.
  const hasReal = all.some((p) => !p.isDemo);
  const preferReal = (list: ProductSummary[]) => (hasReal ? list.filter((p) => !p.isDemo) : list);
  const sale = preferReal(all.filter((p) => p.compareAtPrice && p.compareAtPrice > p.price && p.stock > 0)).sort((a, b) => b.compareAtPrice! / b.price - a.compareAtPrice! / a.price);
  const levelCounts: Record<string, number> = {};
  for (const r of preferReal(rackets)) for (const l of ([] as string[]).concat((r.specs.level as string[] | string) ?? [])) levelCounts[l] = (levelCounts[l] ?? 0) + 1;

  const brandCounts = new Set(preferReal(all).map((p) => p.brandSlug));
  const brands = (await getBrands()).filter((b) => brandCounts.has(b.slug));
  const { store, stringing, festive: festiveCfg } = await getSettings();
  const festive = festiveState(festiveCfg.newYear);
  // Demo articles (drawn covers) give way once the store has its own products; its own articles show.
  const posts = (hasReal ? (await getPosts(locale)).filter((p) => !p.isDemo) : await getPosts(locale)).slice(0, 3);
  const categories = await getCategoryTree(locale);
  // Product tabs: one per category the shop shows (rackets, strings…), then current offers.
  // A category with a single product (e.g. one shoe model) gets no tab of its own.
  const tabCategories = ["rackets", "strings-grips", "accessories", "shoes"]
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter((c): c is (typeof categories)[number] => !!c && c.productCount > 1);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": absolute("/#org"),
              name: "Vamos",
              url: absolute(href("/")),
              logo: absolute("/brand/vamos-logo.svg"),
              ...(store.email && { email: store.email, contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: store.email } }),
            },
            {
              "@type": "WebSite",
              "@id": absolute("/#website"),
              name: "Vamos",
              url: absolute(href("/")),
              inLanguage: locale,
              publisher: { "@id": absolute("/#org") },
              potentialAction: { "@type": "SearchAction", target: `${absolute(href("/shop"))}?q={search_term_string}`, "query-input": "required name=search_term_string" },
            },
          ],
        })}
      />
      <Hero festive={festive} stringing={stringing.enabled} />
      {festive && <GiftGuide d={d} locale={locale} festive={festive} products={preferReal(all)} stringing={stringing.enabled} />}
      <Values d={d} />
      <CategoryBento categories={categories} d={d} locale={locale} />
      <StringingBand d={d} locale={locale} enabled={stringing.enabled} />
      <ProductTabs
        tabs={
          tabCategories.length
            ? [
                ...tabCategories.map((c) => ({ id: c.slug, label: c.name, products: realFirst(all.filter((p) => p.topCategorySlug === c.slug)), href: href(`/shop/${c.slug}`) })),
                { id: "sale", label: d.home.tabSale, products: sale, href: href("/sale") },
              ]
            : [
                { id: "new", label: d.home.tabNew, products: all.filter((p) => p.isNew).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || b.createdAt - a.createdAt), href: href("/shop?sort=newest") },
                { id: "best", label: d.home.tabBest, products: await bestsellers(locale, 8), href: href("/shop") },
                { id: "sale", label: d.home.tabSale, products: sale, href: href("/sale") },
              ]
        }
      />
      {tech && <TechSpotlight product={tech} />}
      {/* Shown once rackets carry a player level (Admin → Products → specs). */}
      {Object.keys(levelCounts).length > 0 && <Levels d={d} locale={locale} counts={levelCounts} />}
      <PromoBand d={d} locale={locale} products={sale} />
      <Brands d={d} locale={locale} brands={brands} />
      <Journal d={d} locale={locale} posts={posts} index={Object.keys(levelCounts).length > 0 ? "05" : "04"} />
      <Service d={d} payLater={activeProvider() === "manual"} />
    </>
  );
}
