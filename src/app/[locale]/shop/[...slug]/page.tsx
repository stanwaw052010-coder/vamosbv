import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { categoryIdsFor, findCategory, getAllProducts, getCategoryTree } from "@/lib/catalog/queries";
import { alternates } from "@/lib/seo";
import type { Locale } from "@/lib/i18n/config";
import { CatalogView } from "@/components/catalog/CatalogView";

async function resolve(locale: Locale, slug: string[]) {
  if (slug.length > 2) return null;
  const tree = await getCategoryTree(locale);
  const leaf = findCategory(tree, slug[slug.length - 1]);
  if (!leaf) return null;
  // The URL must match the real hierarchy: /shop/parent or /shop/parent/child.
  if (slug.length === 2 && leaf.parent?.slug !== slug[0]) return null;
  if (slug.length === 1 && leaf.parent) return null;
  return { tree, ...leaf };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/shop/[...slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const r = await resolve(locale, slug);
  if (!r) return {};
  return {
    title: r.parent ? `${r.node.name} — ${r.parent.name}` : r.node.name,
    description: r.node.description || r.parent?.description || undefined,
    alternates: alternates(locale, `/shop/${slug.join("/")}`),
    openGraph: r.node.artUrl ? { images: [{ url: r.node.artUrl.replace("/1.svg", "/2.svg") }] } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/shop/[...slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const sp = await searchParams;
  const r = await resolve(locale, slug);
  if (!r) notFound();
  const { d, href } = getI18n(locale);
  const { node, parent } = r;
  const root = parent ?? node;
  const ids = new Set(categoryIdsFor(node));
  const products = (await getAllProducts(locale)).filter((p) => ids.has(p.categoryId));
  const filterKeys = node.filters.length ? node.filters : root.filters;
  const crumbs = [
    { label: d.product.home, href: href("/") },
    { label: d.catalog.title, href: href("/shop") },
    { label: root.name, href: href(`/shop/${root.slug}`) },
    ...(parent ? [{ label: node.name, href: href(`/shop/${root.slug}/${node.slug}`) }] : []),
  ];
  const links = root.children.length
    ? [
        { href: href(`/shop/${root.slug}`), label: d.catalog.all, count: root.productCount, active: !parent },
        ...root.children.map((c) => ({ href: href(`/shop/${root.slug}/${c.slug}`), label: c.name, count: c.productCount, active: c.slug === node.slug })),
      ]
    : undefined;
  return (
    <CatalogView
      locale={locale}
      searchParams={sp}
      products={products}
      title={node.name}
      eyebrow={parent ? parent.name : d.catalog.title}
      description={node.description || root.description}
      crumbs={crumbs}
      filterKeys={filterKeys}
      links={links}
      art={root.image || (root.artUrl ? root.artUrl.replace("/1.svg", "/1.svg") : null)}
    />
  );
}
