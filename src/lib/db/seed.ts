/**
 * Seeds settings, the first admin account and, with `demo`, the demo catalogue.
 * Idempotent: existing settings, the admin and an existing catalogue are left untouched.
 * Used by `npm run db:seed` and by the self-resetting preview on serverless hosts (see lib/storage).
 */
import { and, eq } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as s from "./schema";
import { demoBrands, demoCategories, demoProducts } from "../demo/catalog";
import { demoPosts } from "../demo/posts";
import { buildDescription, buildTagline } from "../demo/copy";
import { defaultSettings } from "../settings-schema";
import { hashPassword } from "../auth/password";
import { storeBrands, storeDescription, storeProducts, storeTagline } from "../catalog/store-catalog";

/**
 * The store's real products (own photos, details from the packaging). Added as active products
 * without a price, so the shop shows them as "price on request" until the store enters a price and
 * stock. Existing rows (matched by slug) are never touched, so admin edits survive a re-seed.
 */
function seedStoreCatalog(db: BetterSQLite3Database<typeof s>, log: (message: string) => void) {
  let added = 0;
  db.transaction((tx) => {
    const catId = (slug: string): number | null => {
      const found = tx.select({ id: s.categories.id }).from(s.categories).where(eq(s.categories.slug, slug)).get();
      if (found) return found.id;
      const def = demoCategories.find((c) => c.slug === slug);
      if (!def) return null;
      const parentId = def.parent ? catId(def.parent) : null;
      const position = demoCategories.indexOf(def);
      return tx.insert(s.categories).values({ slug, parentId, name: def.name, description: def.description ?? null, filters: def.filters, art: def.art ?? null, position }).returning({ id: s.categories.id }).get().id;
    };
    const brandId = (slug: string) => {
      const found = tx.select({ id: s.brands.id }).from(s.brands).where(eq(s.brands.slug, slug)).get();
      if (found) return found.id;
      const b = storeBrands.find((x) => x.slug === slug)!;
      return tx.insert(s.brands).values({ slug, name: b.name, position: 100 + storeBrands.indexOf(b) }).returning({ id: s.brands.id }).get().id;
    };
    storeProducts.forEach((p, i) => {
      const existing = tx.select({ id: s.products.id }).from(s.products).where(eq(s.products.slug, p.slug)).get();
      if (existing) {
        // The photos were re-cut and renamed (<slug>-1.webp -> <slug>.webp): point old rows at the new files.
        p.images.forEach((url) =>
          tx.update(s.productImages).set({ url }).where(and(eq(s.productImages.productId, existing.id), eq(s.productImages.url, url.replace(/\.webp$/, "-1.webp")))).run(),
        );
        return;
      }
      const categoryId = catId(p.category);
      if (!categoryId) return;
      const row = tx
        .insert(s.products)
        .values({
          slug: p.slug,
          sku: p.sku,
          name: p.name,
          brandId: brandId(p.brand),
          categoryId,
          tagline: storeTagline(p),
          description: storeDescription(p),
          // No price was supplied: 0 shows "price on request" until an admin enters one.
          price: 0,
          specs: p.specs,
          optionKey: "length",
          colorName: p.colorName,
          colorHex: p.colorHex,
          styleGroup: p.styleGroup ?? null,
          status: "active",
          isDemo: false,
          position: 200 + i,
        })
        .returning({ id: s.products.id })
        .get();
      tx.insert(s.productVariants).values({ productId: row.id, sku: `${p.sku}-reel`, optionValue: "reel", price: null, stock: 0, position: 0 }).run();
      p.images.forEach((url, j) => tx.insert(s.productImages).values({ productId: row.id, url, alt: p.name, position: j + 1 }).run());
      added++;
    });
  });
  if (added) log(`✓ Store catalogue: ${added} products added as "price on request" (enter price and stock in Admin → Products)`);
}

export function seedDatabase(db: BetterSQLite3Database<typeof s>, opts: { demo: boolean; log?: (message: string) => void }) {
  const log = opts.log ?? (() => {});
  // Settings (never overwrite values an admin already changed)
  for (const [key, value] of Object.entries(defaultSettings)) {
    const existing = db.select().from(s.settings).where(eq(s.settings.key, key)).get();
    if (!existing) db.insert(s.settings).values({ key, value }).run();
  }

  // First admin
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@store.local").toLowerCase();
  const DEFAULT_ADMIN_PASSWORD = "ChangeMe-2027!";
  const adminPassword = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
  if (!db.select().from(s.users).where(eq(s.users.email, adminEmail)).get()) {
    // The default password is published in this repository: never use it outside demo mode.
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "false" && (adminPassword === DEFAULT_ADMIN_PASSWORD || adminPassword.length < 12)) {
      throw new Error("Set ADMIN_PASSWORD (12+ characters, not the default) before seeding a live store.");
    }
    db.insert(s.users).values({ email: adminEmail, passwordHash: hashPassword(adminPassword), name: "Store admin", role: "admin", emailVerifiedAt: new Date() }).run();
    log(`✓ Admin account created: ${adminEmail}`);
  }

  if (opts.demo) {
    const hasProducts = db.select({ id: s.products.id }).from(s.products).limit(1).get();
    if (hasProducts) {
      log("• Catalog already present — skipping demo data (use `npm run db:reset` to start over).");
    } else {
      db.transaction((tx) => {
        const catIds = new Map<string, number>();
        demoCategories.forEach((c, i) => {
          const row = tx
            .insert(s.categories)
            .values({
              slug: c.slug,
              parentId: c.parent ? catIds.get(c.parent)! : null,
              name: c.name,
              description: c.description ?? null,
              filters: c.filters,
              art: c.art ?? null,
              position: i,
            })
            .returning({ id: s.categories.id })
            .get();
          catIds.set(c.slug, row.id);
        });
        const brandIds = new Map<string, number>();
        demoBrands.forEach((b, i) => {
          const row = tx.insert(s.brands).values({ slug: b.slug, name: b.name, position: i }).returning({ id: s.brands.id }).get();
          brandIds.set(b.slug, row.id);
        });
        demoProducts.forEach((p, i) => {
          const row = tx
            .insert(s.products)
            .values({
              slug: p.slug,
              sku: p.sku,
              name: p.name,
              brandId: brandIds.get(p.brand)!,
              categoryId: catIds.get(p.category)!,
              tagline: buildTagline(p.archetype),
              description: buildDescription(p.copy, { name: p.name, specs: p.specs }, p.archetype),
              price: p.price,
              compareAtPrice: p.compareAt ?? null,
              specs: p.specs,
              optionKey: p.optionKey ?? null,
              colorName: p.color?.name ?? null,
              colorHex: p.color?.hex ?? null,
              styleGroup: p.styleGroup ?? null,
              featured: !!p.featured,
              isNew: !!p.isNew,
              isDemo: true,
              position: i,
              // stagger creation dates so "newest" sorting is meaningful
              createdAt: new Date(Date.now() - (p.isNew ? i : 60 + i) * 86400000),
            })
            .returning({ id: s.products.id })
            .get();
          p.variants.forEach((v, j) => {
            tx.insert(s.productVariants)
              .values({
                productId: row.id,
                sku: v.value ? `${p.sku}-${v.value.replace(/[^a-zA-Z0-9]+/g, "")}` : p.sku,
                optionValue: v.value,
                price: v.price ?? null,
                stock: v.stock,
                position: j,
              })
              .run();
          });
          [1, 2, 3, 4].forEach((view) => {
            tx.insert(s.productImages).values({ productId: row.id, url: `/demo/products/${p.slug}/${view}.svg`, alt: p.name, position: view }).run();
          });
        });
        demoPosts.forEach((post) => {
          tx.insert(s.posts)
            .values({
              slug: post.slug,
              title: post.title,
              excerpt: post.excerpt,
              body: post.body,
              topic: post.topic,
              cover: post.cover,
              readingMinutes: post.readingMinutes,
              isDemo: true,
              publishedAt: new Date(Date.now() - post.daysAgo * 86400000),
            })
            .run();
        });
      });
      log(`✓ Demo catalog: ${demoCategories.length} categories, ${demoBrands.length} brands, ${demoProducts.length} products, ${demoPosts.length} articles`);
    }
  }
  seedStoreCatalog(db, log);
  log("✓ Seed complete");
}
