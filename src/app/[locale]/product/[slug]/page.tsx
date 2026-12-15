import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getApprovedReviews, getProductDetail, relatedProducts } from "@/lib/catalog/queries";
import { isPriceOnRequest } from "@/lib/catalog/types";
import { getSettings } from "@/lib/settings";
import { tr } from "@/lib/i18n/config";
import { alternates, absolute, jsonLd } from "@/lib/seo";
import { site } from "@/config/site";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { SpecTable, RacketScales } from "@/components/product/SpecTable";
import { Reviews } from "@/components/product/Reviews";
import { ProductRail } from "@/components/product/ProductRail";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { stringOptions } from "@/lib/stringing/server";
import { activeProvider } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const p = await getProductDetail(locale, slug);
  if (!p) return {};
  const desc = (p.tagline ? `${p.tagline} ` : "") + p.description.slice(0, 150);
  const image = p.images[0]?.startsWith("/demo/products/") ? `/demo/products/${p.slug}/1.svg` : p.images[0];
  return {
    title: `${p.name}`,
    description: desc,
    alternates: alternates(locale, `/product/${p.slug}`),
    openGraph: { type: "website", title: p.name, description: desc, images: image ? [{ url: image, alt: p.name }] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const p = await getProductDetail(locale, slug);
  if (!p) notFound();
  const { d, href, fmt } = getI18n(locale);
  const reviews = await getApprovedReviews(p.id);
  const related = await relatedProducts(locale, p, 10);
  const { shipping } = await getSettings();
  const homeEta = shipping.methods.find((m) => m.enabled && m.type === "home");
  const pct = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const isRacket = p.specs.productType === "racket" || p.topCategorySlug === "rackets";
  // Stringing service call-to-action: rackets prefill the racket, offered strings prefill the string.
  const stringing = (await getSettings()).stringing.enabled
    ? isRacket && p.specs.productType === "racket"
      ? { title: d.stringing.ctaRacketTitle, text: d.stringing.ctaRacketText, button: d.stringing.ctaRacketButton, href: `${href("/stringing/book")}?racket=${p.slug}` }
      : (await stringOptions(locale)).some((o) => o.id === p.id)
        ? { title: d.stringing.ctaStringTitle, text: d.stringing.ctaStringText, button: d.stringing.ctaStringButton, href: `${href("/stringing/book")}?string=${p.slug}` }
        : null
    : null;

  const crumbs = [
    { label: d.product.home, href: href("/") },
    ...p.breadcrumbs.map((b) => ({ label: b.name, href: href(b.path) })),
    { label: p.name },
  ];

  // No Offer without a real price (price on request): search engines must not read it as free.
  const offers = p.variants
    .filter((v) => v.price > 0)
    .map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      price: (v.price / 100).toFixed(2),
      priceCurrency: site.currency,
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: absolute(href(`/product/${p.slug}`)),
      itemCondition: "https://schema.org/NewCondition",
    }));
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: p.description,
    image: p.allImages.map((i) => absolute(i.url)),
    brand: { "@type": "Brand", name: p.brand },
    category: p.categoryName,
    ...(p.colorName ? { color: p.colorName } : {}),
    ...(offers.length ? { offers } : {}),
    ...(reviews.length
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1), reviewCount: reviews.length },
          review: reviews.slice(0, 5).map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.authorName }, reviewRating: { "@type": "Rating", ratingValue: r.rating }, reviewBody: r.body })),
        }
      : {}),
  };

  const badges = (
    <>
      {p.stock <= 0 && !isPriceOnRequest(p) && <Badge tone="neutral">{d.product.soldOut}</Badge>}
      {p.stock > 0 && pct > 0 && <Badge tone="sale">−{pct}%</Badge>}
      {p.stock > 0 && p.isNew && <Badge tone="new">{d.product.new}</Badge>}
    </>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <div className="container-x pt-6">
        <Breadcrumbs items={crumbs} label={d.product.breadcrumb} />
      </div>
      <div className="container-x grid gap-10 pb-16 pt-6 lg:grid-cols-12 lg:gap-12 xl:gap-16">
        <div className="lg:col-span-7">
          <Gallery images={p.allImages} name={p.name} badges={badges} />
        </div>
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <BuyBox product={p} colourways={p.colourways} delivery={{ freeThreshold: shipping.freeShippingThreshold, eta: homeEta ? tr(homeEta.eta, locale).toLowerCase() : null, confirmed: shipping.confirmed, payLater: activeProvider() === "manual" }} />
            {stringing && (
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[12px] bg-court-900 p-5 text-chalk">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="flex items-center gap-2 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-optic" aria-hidden />
                    {stringing.title}
                  </p>
                  <p className="mt-1 text-sm text-chalk/75">{stringing.text}</p>
                </div>
                <ButtonLink href={stringing.href} variant="accent" size="sm" arrow>
                  {stringing.button}
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-line bg-paper">
        <div className="container-x grid gap-14 py-16 sm:py-20 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <h2 className="t-eyebrow text-court-600">{d.product.description}</h2>
            <p className="mt-5 text-[1.1875rem] leading-relaxed tracking-[-0.005em] text-ink">{p.description}</p>
            {!p.hasTranslation && locale !== "en" && <p className="mt-4 text-xs text-ink-mute">{d.blog.translationNote}</p>}
          </Reveal>
          <Reveal className="space-y-8 lg:col-span-6 lg:col-start-7" delay={0.08}>
            {isRacket && <RacketScales specs={p.specs} locale={locale} title={d.product.keySpecs} />}
            <div>
              <h2 className="t-eyebrow mb-4 text-court-600">{d.product.specifications}</h2>
              <SpecTable
                specs={p.specs}
                locale={locale}
                extra={[
                  { label: d.compare.brand, value: p.brand },
                  ...(p.colorName ? [{ label: d.product.colour, value: p.colorName }] : []),
                  { label: d.product.sku, value: p.sku },
                ]}
              />
            </div>
          </Reveal>
        </div>
      </div>

      <div className="container-x py-16 sm:py-20">
        <Reviews reviews={reviews} locale={locale} productId={p.id} slug={p.slug} />
      </div>

      <div className="border-t border-line">
        <ProductRail title={d.product.related} products={related} eyebrow={fmt(d.nav.shopCategory, { name: p.categoryName })} />
      </div>
      <RecentlyViewed excludeId={p.id} />
    </>
  );
}
