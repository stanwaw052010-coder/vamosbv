import type { Metadata } from "next";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getAllProducts, getCategoryTree } from "@/lib/catalog/queries";
import { alternates } from "@/lib/seo";
import { CatalogView } from "@/components/catalog/CatalogView";

export async function generateMetadata({ params }: PageProps<"/[locale]/sale">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  return { title: d.sale.title, description: d.sale.intro, alternates: alternates(locale, "/sale") };
}

export default async function SalePage({ params, searchParams }: PageProps<"/[locale]/sale">) {
  const locale = await resolveLocale(params);
  const { d, href } = getI18n(locale);
  const products = (await getAllProducts(locale)).filter((p) => p.compareAtPrice && p.compareAtPrice > p.price);
  return (
    <CatalogView
      locale={locale}
      searchParams={await searchParams}
      products={products}
      title={d.sale.title}
      description={products.length ? d.sale.intro : d.sale.empty}
      crumbs={[{ label: d.product.home, href: href("/") }, { label: d.sale.title }]}
      filterKeys={["size", "grip"]}
      categoryFacet={await getCategoryTree(locale)}
      tone="sale"
    />
  );
}
