import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getAllProducts, getCategoryTree, searchProducts } from "@/lib/catalog/queries";
import { alternates } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/CatalogView";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d, fmt } = getI18n(locale);
  const q = (await searchParams).q;
  if (typeof q === "string" && q.trim()) return { title: fmt(d.catalog.searchTitle, { q: q.trim().slice(0, 60) }), robots: { index: false } };
  return { title: d.catalog.allTitle, description: d.meta.description, alternates: alternates(locale, "/shop") };
}

export default async function ShopPage({ params, searchParams }: PageProps<"/[locale]/shop">) {
  const locale = await resolveLocale(params);
  const sp = await searchParams;
  const { d, fmt, href } = getI18n(locale);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const tree = await getCategoryTree(locale);
  const products = q ? await searchProducts(locale, q) : await getAllProducts(locale);
  return (
    <CatalogView
      locale={locale}
      searchParams={sp}
      products={products}
      ranked={!!q}
      title={q ? fmt(d.catalog.searchTitle, { q }) : d.catalog.allTitle}
      eyebrow={q ? d.search.label : d.catalog.title}
      crumbs={[{ label: d.product.home, href: href("/") }, { label: d.catalog.title, href: href("/shop") }, ...(q ? [{ label: `“${q}”` }] : [])]}
      filterKeys={["colorFamily", "level", "surface", "gender"]}
      categoryFacet={tree}
      links={q ? undefined : tree.map((c) => ({ href: href(`/shop/${c.slug}`), label: c.name, count: c.productCount }))}
    />
  );
}
