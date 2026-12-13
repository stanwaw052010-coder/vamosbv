import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getAllProducts, bestsellers, getBrands, getCategoryTree } from "@/lib/catalog/queries";
import { attrLabel, formatAttrValue } from "@/lib/catalog/attributes";
import { getPosts } from "@/lib/content/posts";
import { getSettings } from "@/lib/settings";
import { getInstagramPosts } from "@/lib/integrations/instagram";
import { alternates, absolute, jsonLd } from "@/lib/seo";
import type { ProductSummary } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { Hero, type HeroProduct } from "@/components/home/Hero";
import { Values } from "@/components/home/Values";
import { CategoryBento } from "@/components/home/CategoryBento";
import { ProductTabs } from "@/components/home/ProductTabs";
import { TechSpotlight, type SpotlightProduct } from "@/components/home/TechSpotlight";
import { Levels } from "@/components/home/Levels";
import { PromoBand } from "@/components/home/PromoBand";
import { Brands } from "@/components/home/Brands";
import { Journal } from "@/components/home/Journal";
import { Instagram } from "@/components/home/Instagram";
import { Service } from "@/components/home/Service";
import { StringingBand } from "@/components/home/StringingBand";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return { alternates: alternates(locale, "/") };
}

/** Use the transparent cut-out render for generated demo imagery, otherwise the uploaded photo. */
const view = (p: ProductSummary, n: number) => (p.images[0]?.startsWith("/demo/products/") ? `/demo/products/${p.slug}/${n}.svg` : (p.images[Math.min(n - 1, p.images.length - 1)] ?? ""));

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
  const all = getAllProducts(locale);
  const rackets = all.filter((p) => p.topCategorySlug === "rackets");

  const heroP = pick(rackets, ["kinetik-velocity-100"], (p) => p.topCategorySlug === "rackets" && p.featured);
  const hero: HeroProduct | null = heroP
    ? {
        slug: heroP.slug,
        name: heroP.name,
        brand: heroP.brand,
        image: view(heroP, 5),
        specs: ["headSize", "weight", "stringPattern"].map((k) => spec(heroP, k, locale)).filter((x): x is { label: string; value: string } => !!x),
      }
    : null;

  const techP = pick(rackets, ["kinetik-velocity-98-tour", "aurelle-precision-98"], (p) => p.topCategorySlug === "rackets" && p.id !== heroP?.id);
  const tech: SpotlightProduct | null = techP
    ? {
        slug: techP.slug,
        name: techP.name,
        brand: techP.brand,
        image: view(techP, 2),
        detail: view(techP, 3),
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

  const newest = [...all].filter((p) => p.isNew).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || b.createdAt - a.createdAt);
  const sale = all.filter((p) => p.compareAtPrice && p.compareAtPrice > p.price && p.stock > 0).sort((a, b) => b.compareAtPrice! / b.price - a.compareAtPrice! / a.price);
  const levelCounts: Record<string, number> = {};
  for (const r of rackets) for (const l of ([] as string[]).concat((r.specs.level as string[] | string) ?? [])) levelCounts[l] = (levelCounts[l] ?? 0) + 1;

  const brandCounts = new Set(all.map((p) => p.brandSlug));
  const brands = getBrands().filter((b) => brandCounts.has(b.slug));
  const { store, stringing } = getSettings();
  const [posts, insta] = [getPosts(locale, 3), await getInstagramPosts(6)];
  const placeholders = all.filter((p) => p.featured).slice(0, 6).map((p) => view(p, 4));
  const categories = getCategoryTree(locale);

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
      <Hero product={hero} />
      <Values d={d} />
      <CategoryBento categories={categories} d={d} locale={locale} />
      <StringingBand d={d} locale={locale} enabled={stringing.enabled} />
      <ProductTabs
        tabs={[
          { id: "new", label: d.home.tabNew, products: newest, href: href("/shop?sort=newest") },
          { id: "best", label: d.home.tabBest, products: bestsellers(locale, 8), href: href("/shop") },
          { id: "sale", label: d.home.tabSale, products: sale, href: href("/sale") },
        ]}
      />
      {tech && <TechSpotlight product={tech} />}
      <Levels d={d} locale={locale} counts={levelCounts} />
      <PromoBand d={d} locale={locale} products={sale} />
      <Brands d={d} locale={locale} brands={brands} />
      <Journal d={d} locale={locale} posts={posts} />
      <Instagram d={d} handle={store.instagramHandle} posts={insta} placeholders={placeholders} />
      <Service d={d} />
    </>
  );
}
