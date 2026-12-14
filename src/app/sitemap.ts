import type { MetadataRoute } from "next";
import { and, eq, lte, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { locales, intlLocale } from "@/lib/i18n/config";
import { lp } from "@/lib/i18n/paths";
import { absolute } from "@/lib/seo";
import { visibleCategoryIds } from "@/lib/catalog/queries";

export const dynamic = "force-dynamic";

function entry(path: string, lastModified?: Date, priority = 0.6): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((l) => [intlLocale[l], absolute(lp(l, path))]));
  return locales.map((l) => ({ url: absolute(lp(l, path)), lastModified, priority, alternates: { languages } }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await db.select({ slug: s.posts.slug, updatedAt: s.posts.updatedAt }).from(s.posts).where(and(eq(s.posts.status, "published"), lte(s.posts.publishedAt, new Date()))).all();
  const onSale = await db.select({ id: s.products.id }).from(s.products).where(and(eq(s.products.status, "active"), sql`${s.products.compareAtPrice} > ${s.products.price}`)).limit(1).get();
  const statics = ["/", "/shop", "/stringing", "/stringing/book", "/stringing/string-finder", "/racket-finder", ...(onSale ? ["/sale"] : []), ...(posts.length ? ["/journal"] : []), "/about", "/contact", "/delivery", "/legal/privacy", "/legal/terms"];
  const shown = await visibleCategoryIds();
  const all = await db.select({ id: s.categories.id, slug: s.categories.slug, parentId: s.categories.parentId, updatedAt: s.categories.updatedAt }).from(s.categories).all();
  const bySlug = new Map(all.map((c) => [c.id, c]));
  const products = (await db.select({ slug: s.products.slug, categoryId: s.products.categoryId, updatedAt: s.products.updatedAt }).from(s.products).where(eq(s.products.status, "active")).all()).filter((p) => shown.has(p.categoryId));
  const filled = new Set(products.map((p) => p.categoryId));
  // Empty subcategories have no page (they are left out of the category tree).
  const cats = all.filter((c) => shown.has(c.id) && (!c.parentId || filled.has(c.id)));
  const catPaths = cats.map((c) => {
    const parent = c.parentId ? bySlug.get(c.parentId) : null;
    return { path: `/shop/${parent ? `${parent.slug}/` : ""}${c.slug}`, updatedAt: c.updatedAt };
  });
  return [
    ...statics.flatMap((p) => entry(p, undefined, p === "/" ? 1 : 0.7)),
    ...catPaths.flatMap((c) => entry(c.path, c.updatedAt, 0.8)),
    ...products.flatMap((p) => entry(`/product/${p.slug}`, p.updatedAt, 0.9)),
    ...posts.flatMap((p) => entry(`/journal/${p.slug}`, p.updatedAt, 0.5)),
  ];
}
