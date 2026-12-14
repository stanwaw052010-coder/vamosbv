import "server-only";
import { cache } from "react";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { tr, type Locale } from "@/lib/i18n/config";
import { formatOptionValue, optionLabels } from "./attributes";
import type { CategoryNode, ProductSummary, VariantSummary } from "./types";

// ─── Categories ─────────────────────────────────────────────────────────────
const allCategoryRows = cache(() =>
  db.select().from(s.categories).orderBy(s.categories.position).all(),
);

export const getCategoryTree = cache(async (locale: Locale): Promise<CategoryNode[]> => {
  const rows = await allCategoryRows();
  const counts = new Map<number, number>();
  for (const r of await db
    .select({ categoryId: s.products.categoryId, n: sql<number>`count(*)` })
    .from(s.products)
    .where(eq(s.products.status, "active"))
    .groupBy(s.products.categoryId)
    .all())
    counts.set(r.categoryId, r.n);

  const nodes = new Map<number, CategoryNode>();
  for (const r of rows) {
    nodes.set(r.id, {
      id: r.id,
      slug: r.slug,
      name: tr(r.name, locale),
      description: tr(r.description, locale),
      parentId: r.parentId,
      filters: r.filters ?? [],
      image: r.image,
      artUrl: r.art ? `/demo/categories/${r.slug}/1.svg` : null,
      position: r.position,
      children: [],
      productCount: counts.get(r.id) ?? 0,
    });
  }
  const roots: CategoryNode[] = [];
  for (const r of rows) {
    const node = nodes.get(r.id)!;
    if (!r.visible) continue;
    if (r.parentId && nodes.has(r.parentId)) nodes.get(r.parentId)!.children.push(node);
    else if (!r.parentId) roots.push(node);
  }
  for (const root of roots) {
    // Subcategories without products are left out of menus and category pages.
    root.children = root.children.filter((c) => c.productCount > 0);
    root.productCount += root.children.reduce((a, c) => a + c.productCount, 0);
  }
  return roots;
});

export function findCategory(tree: CategoryNode[], slug: string): { node: CategoryNode; parent: CategoryNode | null } | null {
  for (const root of tree) {
    if (root.slug === slug) return { node: root, parent: null };
    for (const child of root.children) if (child.slug === slug) return { node: child, parent: root };
  }
  return null;
}

export function categoryIdsFor(node: CategoryNode): number[] {
  return [node.id, ...node.children.map((c) => c.id)];
}

/** Ids of categories shown in the shop: visible, and under a visible parent. */
export const visibleCategoryIds = cache(async (): Promise<Set<number>> => {
  const rows = await allCategoryRows();
  const byId = new Map(rows.map((r) => [r.id, r]));
  return new Set(rows.filter((r) => r.visible && (!r.parentId || byId.get(r.parentId)?.visible !== false)).map((r) => r.id));
});

export const getBrands = cache(() => db.select().from(s.brands).orderBy(s.brands.position, s.brands.name).all());

// ─── Products ───────────────────────────────────────────────────────────────
/** Every active product in a category the shop shows, summarised for the given locale. Memoised per request. */
export const getAllProducts = cache(async (locale: Locale): Promise<ProductSummary[]> => {
  const shown = await visibleCategoryIds();
  const products = (await db.select().from(s.products).where(eq(s.products.status, "active")).all()).filter((p) => shown.has(p.categoryId));
  if (!products.length) return [];
  const ids = products.map((p) => p.id);
  const brands = new Map((await db.select().from(s.brands).all()).map((b) => [b.id, b]));
  const cats = new Map((await allCategoryRows()).map((c) => [c.id, c]));
  const variants = await db.select().from(s.productVariants).where(inArray(s.productVariants.productId, ids)).orderBy(s.productVariants.position).all();
  const images = await db.select().from(s.productImages).where(inArray(s.productImages.productId, ids)).orderBy(s.productImages.position).all();
  const ratings = await db
    .select({ productId: s.reviews.productId, avg: sql<number>`avg(${s.reviews.rating})`, n: sql<number>`count(*)` })
    .from(s.reviews)
    .where(eq(s.reviews.status, "approved"))
    .groupBy(s.reviews.productId)
    .all();
  const sales = await db
    .select({ productId: s.orderItems.productId, n: sql<number>`sum(${s.orderItems.quantity})` })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
    .where(inArray(s.orders.paymentStatus, ["paid"]))
    .groupBy(s.orderItems.productId)
    .all();

  const vBy = group(variants, (v) => v.productId);
  const iBy = group(images, (i) => i.productId);
  const rBy = new Map(ratings.map((r) => [r.productId, r]));
  const sBy = new Map(sales.map((r) => [r.productId, r.n]));

  return products.map((p) => {
    const cat = cats.get(p.categoryId);
    const top = cat?.parentId ? cats.get(cat.parentId) : cat;
    const brand = brands.get(p.brandId);
    const vs: VariantSummary[] = (vBy.get(p.id) ?? []).map((v) => {
      const price = v.price ?? p.price;
      return {
        id: v.id,
        sku: v.sku,
        value: v.optionValue,
        label: formatOptionValue(p.optionKey, v.optionValue, locale),
        stock: v.stock,
        price,
        compareAtPrice: p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((price * p.compareAtPrice) / p.price) : null,
      };
    });
    const prices = vs.map((v) => v.price);
    const minPrice = prices.length ? Math.min(...prices) : p.price;
    const cheapest = vs.find((v) => v.price === minPrice);
    const r = rBy.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      sku: p.sku,
      brand: brand?.name ?? "",
      brandSlug: brand?.slug ?? "",
      categoryId: p.categoryId,
      categorySlug: cat?.slug ?? "",
      topCategorySlug: top?.slug ?? "",
      categoryName: cat ? tr(cat.name, locale) : "",
      tagline: tr(p.tagline, locale),
      price: minPrice,
      compareAtPrice: cheapest?.compareAtPrice ?? null,
      priceVaries: new Set(prices).size > 1,
      stringingPrice: p.stringingPrice ?? null,
      images: (iBy.get(p.id) ?? []).map((i) => i.url),
      isNew: p.isNew,
      featured: p.featured,
      isDemo: p.isDemo,
      stock: vs.reduce((a, v) => a + Math.max(0, v.stock), 0),
      optionKey: p.optionKey,
      optionLabel: p.optionKey ? tr(optionLabels[p.optionKey] ?? { en: p.optionKey }, locale) : null,
      variants: vs,
      rating: r ? Math.round(r.avg * 10) / 10 : null,
      reviewCount: r?.n ?? 0,
      colorHex: p.colorHex,
      colorName: p.colorName,
      styleGroup: p.styleGroup,
      specs: p.specs ?? {},
      createdAt: p.createdAt.getTime(),
      position: p.position,
      sales: sBy.get(p.id) ?? 0,
    } satisfies ProductSummary;
  });
});

function group<T, K>(rows: T[], key: (r: T) => K) {
  const m = new Map<K, T[]>();
  for (const r of rows) {
    const k = key(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  }
  return m;
}

export async function productsByIds(locale: Locale, ids: number[]): Promise<ProductSummary[]> {
  const all = await getAllProducts(locale);
  const byId = new Map(all.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => !!p);
}

export type ProductDetail = ProductSummary & {
  description: string;
  hasTranslation: boolean;
  allImages: { url: string; alt: string }[];
  breadcrumbs: { slug: string; name: string; path: string }[];
  colourways: { slug: string; colorHex: string | null; colorName: string | null; current: boolean }[];
};

export const getProductDetail = cache(async (locale: Locale, slug: string): Promise<ProductDetail | null> => {
  const row = await db.select().from(s.products).where(and(eq(s.products.slug, slug), eq(s.products.status, "active"))).get();
  if (!row) return null;
  const summary = (await getAllProducts(locale)).find((p) => p.id === row.id);
  if (!summary) return null;
  const images = await db.select().from(s.productImages).where(eq(s.productImages.productId, row.id)).orderBy(s.productImages.position).all();
  const cats = new Map((await allCategoryRows()).map((c) => [c.id, c]));
  const cat = cats.get(row.categoryId);
  const parent = cat?.parentId ? cats.get(cat.parentId) : undefined;
  const breadcrumbs = [] as ProductDetail["breadcrumbs"];
  if (parent) breadcrumbs.push({ slug: parent.slug, name: tr(parent.name, locale), path: `/shop/${parent.slug}` });
  // A subcategory named like its parent (Strings › Strings) adds nothing to the trail.
  if (cat && !(parent && tr(parent.name, locale) === tr(cat.name, locale)))
    breadcrumbs.push({ slug: cat.slug, name: tr(cat.name, locale), path: parent ? `/shop/${parent.slug}/${cat.slug}` : `/shop/${cat.slug}` });
  const colourways = row.styleGroup
    ? (await getAllProducts(locale))
        .filter((p) => p.styleGroup === row.styleGroup)
        .map((p) => ({ slug: p.slug, colorHex: p.colorHex, colorName: p.colorName, current: p.id === row.id }))
    : [];
  return {
    ...summary,
    description: tr(row.description, locale),
    hasTranslation: !!row.description?.[locale],
    allImages: images.map((i) => ({ url: i.url, alt: i.alt || row.name })),
    breadcrumbs,
    colourways,
  };
});

export const getApprovedReviews = cache((productId: number) =>
  db
    .select()
    .from(s.reviews)
    .where(and(eq(s.reviews.productId, productId), eq(s.reviews.status, "approved")))
    .orderBy(desc(s.reviews.createdAt))
    .all(),
);

export async function relatedProducts(locale: Locale, product: ProductSummary, limit = 8): Promise<ProductSummary[]> {
  const all = (await getAllProducts(locale)).filter((p) => p.id !== product.id);
  const score = (p: ProductSummary) =>
    (p.categoryId === product.categoryId ? 4 : 0) + (p.topCategorySlug === product.topCategorySlug ? 2 : 0) + (p.brandSlug === product.brandSlug ? 1 : 0) + (p.stock > 0 ? 1 : 0);
  return all
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s || a.p.position - b.p.position)
    .slice(0, limit)
    .map((x) => x.p);
}

export async function bestsellers(locale: Locale, limit = 8): Promise<ProductSummary[]> {
  const all = await getAllProducts(locale);
  return [...all]
    .sort((a, b) => b.sales - a.sales || Number(b.featured) - Number(a.featured) || a.position - b.position)
    .slice(0, limit);
}

// ─── Search ─────────────────────────────────────────────────────────────────
function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s.]/gu, " ");
}

/** Lightweight relevance search across names, brands, categories, SKUs and taglines in every language. */
export async function searchProducts(locale: Locale, query: string): Promise<ProductSummary[]> {
  const terms = normalize(query).split(/\s+/).filter((t) => t.length > 0);
  if (!terms.length) return [];
  const all = await getAllProducts(locale);
  const cats = await allCategoryRows();
  const catText = new Map<number, string>();
  for (const c of cats) {
    const parent = c.parentId ? cats.find((x) => x.id === c.parentId) : undefined;
    catText.set(c.id, normalize([...Object.values(c.name), ...(parent ? Object.values(parent.name) : [])].join(" ")));
  }
  const scored = all
    .map((p) => {
      const name = normalize(`${p.brand} ${p.name}`);
      const hay = `${name} ${normalize(p.sku)} ${catText.get(p.categoryId) ?? ""} ${normalize(p.tagline)} ${normalize(p.colorName ?? "")}`;
      let score = 0;
      for (const t of terms) {
        const stem = t.length > 4 ? t.slice(0, -1) : t;
        if (name.includes(t)) score += 5;
        else if (hay.includes(t)) score += 2;
        else if (hay.includes(stem)) score += 1;
        else return { p, score: 0 };
      }
      return { p, score: score + (p.stock > 0 ? 0.5 : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((x) => x.p);
}

export async function searchCategories(locale: Locale, query: string) {
  const q = normalize(query).trim();
  if (q.length < 2) return [];
  const tree = await getCategoryTree(locale);
  const out: { name: string; path: string }[] = [];
  for (const root of tree) {
    if (normalize(root.name).includes(q)) out.push({ name: root.name, path: `/shop/${root.slug}` });
    for (const c of root.children)
      if (normalize(c.name).includes(q)) out.push({ name: `${root.name} · ${c.name}`, path: `/shop/${root.slug}/${c.slug}` });
  }
  return out.slice(0, 5);
}
