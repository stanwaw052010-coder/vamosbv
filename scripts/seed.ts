/**
 * Seeds settings, the first admin account and (unless --empty) the demo catalog.
 *   npm run db:seed            → demo catalog + settings + admin
 *   npm run db:seed -- --empty → settings + admin only (production start)
 */
import { eq } from "drizzle-orm";
import { connect, schema as s } from "./db";
import { demoBrands, demoCategories, demoProducts } from "../src/lib/demo/catalog";
import { demoPosts } from "../src/lib/demo/posts";
import { buildDescription, buildTagline } from "../src/lib/demo/copy";
import { defaultSettings } from "../src/lib/settings-schema";
import { hashPassword } from "../src/lib/auth/password";

const { db } = connect();
const empty = process.argv.includes("--empty");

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
    console.error("✗ Set ADMIN_PASSWORD (12+ characters, not the default) before seeding a live store.");
    process.exit(1);
  }
  db.insert(s.users).values({ email: adminEmail, passwordHash: hashPassword(adminPassword), name: "Store admin", role: "admin" }).run();
  console.log(`✓ Admin account created: ${adminEmail}`);
}

if (!empty) {
  const hasProducts = db.select({ id: s.products.id }).from(s.products).limit(1).get();
  if (hasProducts) {
    console.log("• Catalog already present — skipping demo data (use `npm run db:reset` to start over).");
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
    console.log(`✓ Demo catalog: ${demoCategories.length} categories, ${demoBrands.length} brands, ${demoProducts.length} products, ${demoPosts.length} articles`);
  }
}
console.log("✓ Seed complete");
