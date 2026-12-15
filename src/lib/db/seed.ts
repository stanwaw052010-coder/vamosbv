/**
 * Seeds settings, the first admin account and, with `demo`, the demo catalogue.
 * Idempotent: existing settings, the admin and an existing catalogue are left untouched. The
 * `seed` settings row remembers what was added once, so rows an admin deleted are not brought back
 * by a later run (a hosted store runs this on every deployment).
 * Used by `npm run db:seed`, by `scripts/prepare-db.ts` (hosted database, at build time) and by the
 * self-resetting preview on serverless hosts (see lib/storage).
 */
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as s from "./schema";
import { demoBrands, demoCategories, demoProducts } from "../demo/catalog";
import { demoPosts } from "../demo/posts";
import { buildDescription, buildTagline } from "../demo/copy";
import { defaultSettings } from "../settings-schema";
import { hashPassword } from "../auth/password";
import { storeBrands, storeCategoryChanges, storeCategoryTexts, storeHiddenCategories, storeItems, storeShownCategories } from "../catalog/store-catalog";

type DB = LibSQLDatabase<typeof s>;

type BatchStatement = BatchItem<"sqlite">;

/** Runs statements in one round trip and one transaction (fast on a hosted database too). */
async function runBatch(db: DB, statements: BatchStatement[]) {
  if (statements.length) await db.batch(statements as [BatchStatement, ...BatchStatement[]]);
}

// Foreign keys are looked up by slug inside the statement, so a whole catalogue goes in one batch.
const categoryId = (slug: string) => sql`(select "id" from ${s.categories} where "slug" = ${slug})`;
const brandId = (slug: string) => sql`(select "id" from ${s.brands} where "slug" = ${slug})`;
const productId = (slug: string) => sql`(select "id" from ${s.products} where "slug" = ${slug})`;

/** What a seed already added once (settings key `seed`). */
type SeedState = { demo?: boolean; storeProducts?: string[]; adminReset?: string; hiddenCategories?: string[]; shownCategories?: string[]; demoRetired?: boolean; prices?: Record<string, number> };
const SEED_KEY = "seed";

/**
 * Prices the store has sent for products already in the shop. Each price is applied once, and only
 * where the product still has no price (0, "price on request") or still has the price the seed set
 * before; a price entered in the admin is never overwritten. Returns what has been applied, by slug.
 */
async function seedStorePrices(db: DB, applied: Record<string, number>, log: (message: string) => void): Promise<Record<string, number>> {
  const priced = storeItems().filter((p) => p.price && applied[p.slug] !== p.price);
  if (!priced.length) return applied;
  const rows = await db.select({ id: s.products.id, slug: s.products.slug, name: s.products.name, price: s.products.price }).from(s.products).where(inArray(s.products.slug, priced.map((p) => p.slug))).all();
  const next = { ...applied };
  const statements: BatchStatement[] = [];
  const set: string[] = [];
  for (const p of priced) {
    const row = rows.find((r) => r.slug === p.slug);
    if (!row) continue; // not in the shop (yet): it gets its price when it is added
    if (row.price === 0 || row.price === applied[p.slug]) {
      if (row.price !== p.price) {
        statements.push(db.update(s.products).set({ price: p.price!, updatedAt: new Date() }).where(eq(s.products.id, row.id)));
        set.push(`${row.name} ${(p.price! / 100).toFixed(2)} €`);
      }
    }
    next[p.slug] = p.price!;
  }
  await runBatch(db, statements);
  if (set.length) log(`✓ Prices from the store: ${set.join(", ")}`);
  return next;
}

/**
 * The store's real products (strings and rackets, own photos). Added as active products without a
 * price, so the shop shows them as "price on request" until the store enters one; rackets come with
 * the grip sizes and quantities from the store's stock list. Existing rows (matched by slug) are never
 * touched, so admin edits survive a re-seed, and a product added once (`done`) is not added again
 * after an admin deleted it.
 * Returns the slugs that are now seeded.
 */
async function seedStoreCatalog(db: DB, done: Set<string>, log: (message: string) => void): Promise<string[]> {
  const storeProducts = storeItems();
  const slugs = storeProducts.map((p) => p.slug);
  const existing = await db.select({ id: s.products.id, slug: s.products.slug }).from(s.products).where(inArray(s.products.slug, slugs)).all();
  const existingId = new Map(existing.map((r) => [r.slug, r.id]));
  // Real products an admin entered by hand: one of them may be a product listed here.
  const handMade = await db.select({ id: s.products.id, name: s.products.name, slug: s.products.slug, sku: s.products.sku }).from(s.products).where(and(eq(s.products.isDemo, false), notInArray(s.products.slug, slugs))).all();
  const key = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  const knownCategories = new Set((await db.select({ slug: s.categories.slug }).from(s.categories).all()).map((r) => r.slug));
  const statements: BatchStatement[] = [];

  // Categories a store product needs, parents first (created only when missing).
  const addCategory = (slug: string): boolean => {
    if (knownCategories.has(slug)) return true;
    const def = demoCategories.find((c) => c.slug === slug);
    if (!def) return false;
    if (def.parent && !addCategory(def.parent)) return false;
    statements.push(
      db.insert(s.categories).values({ slug, parentId: def.parent ? categoryId(def.parent) : null, name: def.name, description: def.description ?? null, filters: def.filters, art: def.art ?? null, position: demoCategories.indexOf(def) }).onConflictDoNothing(),
    );
    knownCategories.add(slug);
    return true;
  };

  // Photos and specs the store has since improved (see StoreItem.previous).
  const improved = storeProducts.filter((p) => p.previous);
  const oldUrls = improved.flatMap((p) => p.previous?.images ?? []);
  const oldImageRows = oldUrls.length
    ? await db.select({ productId: s.productImages.productId, url: s.productImages.url }).from(s.productImages).where(inArray(s.productImages.url, oldUrls)).all()
    : [];
  const improvedIds = improved.map((p) => existingId.get(p.slug)).filter((id): id is number => !!id);
  const improvedRows = improvedIds.length
    ? await db.select({ id: s.products.id, name: s.products.name, specs: s.products.specs, tagline: s.products.tagline, description: s.products.description, colorName: s.products.colorName, colorHex: s.products.colorHex }).from(s.products).where(inArray(s.products.id, improvedIds)).all()
    : [];
  const imagesOf = improvedIds.length ? await db.select({ productId: s.productImages.productId, url: s.productImages.url }).from(s.productImages).where(inArray(s.productImages.productId, improvedIds)).all() : [];
  // Same keys and values, in any key order.
  const same = (a: unknown, b: unknown) => {
    const norm = (v: unknown) => JSON.stringify(Object.entries((v ?? {}) as Record<string, unknown>).sort(([x], [y]) => x.localeCompare(y)));
    return norm(a) === norm(b);
  };
  const inUse = new Set(storeProducts.flatMap((p) => p.images));
  const updated: string[] = [];
  for (const p of improved) {
    const prev = p.previous!;
    const id = existingId.get(p.slug);
    let changed = false;
    {
      // The product still shows exactly the old set (maybe none): swap in the whole new set.
      const current = id ? imagesOf.filter((r) => r.productId === id).map((r) => r.url) : [];
      const swapAll = !!id && current.length === prev.images.length && current.every((u) => prev.images.includes(u)) && p.images.length > 0 && !same(prev.images, p.images);
      if (swapAll) {
        statements.push(db.delete(s.productImages).where(eq(s.productImages.productId, id)));
        statements.push(db.insert(s.productImages).values(p.images.map((url, j) => ({ productId: id, url, alt: p.name, position: j + 1 }))));
        changed = true;
      }
      // Any other row still showing an old photo (a product entered by hand, photos added in the admin):
      // the new photo in the same place. Runs after the delete above, so it never touches that product.
      // A photo another store product still uses (e.g. a sibling model's) stays where it is.
      const others = new Set(oldImageRows.filter((r) => !(swapAll && r.productId === id)).map((r) => r.url));
      prev.images.forEach((url, j) => {
        if (others.has(url) && !inUse.has(url) && p.images[j]) {
          statements.push(db.update(s.productImages).set({ url: p.images[j] }).where(eq(s.productImages.url, url)));
          changed = true;
        }
      });
    }
    // Name, specs, texts and colour: only where they are still what the seed wrote.
    const row = improvedRows.find((r) => r.id === id);
    if (row) {
      const set: Partial<typeof s.products.$inferInsert> = {};
      if (prev.name && row.name === prev.name && p.name !== prev.name) set.name = p.name;
      if (same(row.specs, prev.specs) && !same(row.specs, p.specs)) set.specs = p.specs;
      if (same(row.tagline, prev.tagline) && !same(row.tagline, p.tagline)) set.tagline = p.tagline;
      if (same(row.description, prev.description) && !same(row.description, p.description)) set.description = p.description;
      const oldColour = prev.colorName !== undefined && row.colorName === prev.colorName && (row.colorHex ?? null) === (prev.colorHex ?? null);
      if ((row.colorName == null || oldColour) && p.colorName && (p.colorName !== row.colorName || p.colorHex !== row.colorHex)) {
        Object.assign(set, { colorName: p.colorName, colorHex: p.colorHex });
      }
      if (Object.keys(set).length) {
        statements.push(db.update(s.products).set({ ...set, updatedAt: new Date() }).where(eq(s.products.id, row.id)));
        changed = true;
      }
    }
    if (changed) updated.push(p.name);
  }

  const added: string[] = [];
  const adopted: string[] = [];
  const kept: string[] = [];
  for (const p of storeProducts) {
    const id = existingId.get(p.slug);
    if (id) {
      // The photos were re-cut and renamed (<slug>-1.webp -> <slug>.webp): point old rows at the new files.
      for (const url of p.images) {
        statements.push(db.update(s.productImages).set({ url }).where(and(eq(s.productImages.productId, id), eq(s.productImages.url, url.replace(/\.webp$/, "-1.webp")))));
      }
      continue;
    }
    if (done.has(p.slug)) continue; // deleted in the admin: leave it deleted
    // Already entered by hand (same SKU/EAN, or the name names this product): keep that product and only
    // give it the store's photos. Remembered in the seed state, so this happens once.
    const same = handMade.find((r) => r.sku === p.sku || (!!p.ean && r.sku === p.ean) || p.match.some((k) => key(r.name).includes(k) || key(r.slug).includes(k)));
    if (same) {
      handMade.splice(handMade.indexOf(same), 1);
      if (p.images.length) {
        statements.push(db.delete(s.productImages).where(eq(s.productImages.productId, same.id)));
        statements.push(db.insert(s.productImages).values(p.images.map((url, j) => ({ productId: same.id, url, alt: same.name, position: j + 1 }))));
      }
      (p.images.length ? adopted : kept).push(`${same.name} (#${same.id})`);
      added.push(p.slug);
      continue;
    }
    if (!addCategory(p.category)) continue;
    const brand = storeBrands.find((x) => x.slug === p.brand)!;
    statements.push(db.insert(s.brands).values({ slug: brand.slug, name: brand.name, position: 100 + storeBrands.indexOf(brand) }).onConflictDoNothing());
    statements.push(
      db.insert(s.products).values({
        slug: p.slug,
        sku: p.sku,
        name: p.name,
        brandId: brandId(p.brand),
        categoryId: categoryId(p.category),
        tagline: p.tagline,
        description: p.description,
        // Without a price from the store: 0 shows "price on request" until an admin enters one.
        price: p.price ?? 0,
        specs: p.specs,
        optionKey: p.optionKey,
        colorName: p.colorName,
        colorHex: p.colorHex,
        styleGroup: p.styleGroup,
        status: "active",
        isDemo: false,
        position: p.position,
      }),
    );
    statements.push(db.insert(s.productVariants).values(p.variants.map((v, j) => ({ productId: productId(p.slug), sku: v.sku, optionValue: v.value, price: null, stock: v.stock, position: j }))));
    if (p.images.length) statements.push(db.insert(s.productImages).values(p.images.map((url, j) => ({ productId: productId(p.slug), url, alt: p.name, position: j + 1 }))));
    added.push(p.slug);
  }
  await runBatch(db, statements);
  const inserted = added.length - adopted.length - kept.length;
  if (inserted) log(`✓ Store catalogue: ${inserted} products added as "price on request" (enter price and stock in Admin → Products)`);
  if (adopted.length) log(`✓ Store catalogue: already in the shop, photo replaced: ${adopted.join(", ")}`);
  if (kept.length) log(`✓ Store catalogue: already in the shop, left as is: ${kept.join(", ")}`);
  if (updated.length) log(`✓ Store catalogue: new photos/details from the store: ${updated.join(", ")}`);
  return slugs.filter((slug) => done.has(slug) || existingId.has(slug) || added.includes(slug));
}

/** The demo catalogue and journal, in one batch. */
function demoStatements(db: DB): BatchStatement[] {
  const statements: BatchStatement[] = [];
  // One statement per category, so a parent exists before its children look it up.
  demoCategories.forEach((c, i) => {
    statements.push(db.insert(s.categories).values({ slug: c.slug, parentId: c.parent ? categoryId(c.parent) : null, name: c.name, description: c.description ?? null, filters: c.filters, art: c.art ?? null, position: i }));
  });
  statements.push(db.insert(s.brands).values(demoBrands.map((b, i) => ({ slug: b.slug, name: b.name, position: i }))));
  statements.push(
    db.insert(s.products).values(
      demoProducts.map((p, i) => ({
        slug: p.slug,
        sku: p.sku,
        name: p.name,
        brandId: brandId(p.brand),
        categoryId: categoryId(p.category),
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
      })),
    ),
  );
  statements.push(
    db.insert(s.productVariants).values(
      demoProducts.flatMap((p) =>
        p.variants.map((v, j) => ({
          productId: productId(p.slug),
          sku: v.value ? `${p.sku}-${v.value.replace(/[^a-zA-Z0-9]+/g, "")}` : p.sku,
          optionValue: v.value,
          price: v.price ?? null,
          stock: v.stock,
          position: j,
        })),
      ),
    ),
  );
  statements.push(
    db.insert(s.productImages).values(demoProducts.flatMap((p) => [1, 2, 3, 4].map((view) => ({ productId: productId(p.slug), url: `/demo/products/${p.slug}/${view}.svg`, alt: p.name, position: view })))),
  );
  statements.push(
    db.insert(s.posts).values(
      demoPosts.map((post) => ({
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        body: post.body,
        topic: post.topic,
        cover: post.cover,
        readingMinutes: post.readingMinutes,
        isDemo: true,
        publishedAt: new Date(Date.now() - post.daysAgo * 86400000),
      })),
    ),
  );
  return statements;
}

export const DEFAULT_ADMIN_PASSWORD = "ChangeMe-2027!";

/**
 * What stops ADMIN_EMAIL / ADMIN_PASSWORD from creating an admin of a store that keeps its data
 * (the default password is published in this repository). Names the problem, never the values:
 * this ends up in build logs.
 */
function adminSetupProblem(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const problems: string[] = [];
  if (!email) problems.push("ADMIN_EMAIL is not set");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("ADMIN_EMAIL is not an email address");
  if (!password) problems.push("ADMIN_PASSWORD is not set");
  else if (password === DEFAULT_ADMIN_PASSWORD) problems.push("ADMIN_PASSWORD is the public default password");
  else if (password.length < 12) problems.push("ADMIN_PASSWORD is shorter than 12 characters");
  return problems.length ? problems.join("; ") : null;
}
const FIX_HINT = "Set them in the environment variables (Vercel: project → Settings → Environment Variables), then redeploy.";

/**
 * `hosted`: the database lives on (a hosted database reachable from the internet): the first admin
 * then needs its own ADMIN_PASSWORD even in demo mode, because the default one is public.
 */
export async function seedDatabase(db: DB, opts: { demo: boolean; hosted?: boolean; log?: (message: string) => void }) {
  const log = opts.log ?? (() => {});
  // Settings (never overwrite values an admin already changed)
  const settingRows = await db.select().from(s.settings).all();
  const savedKeys = new Set(settingRows.map((r) => r.key));
  const missing = Object.entries(defaultSettings).filter(([key]) => !savedKeys.has(key));
  if (missing.length) await db.insert(s.settings).values(missing.map(([key, value]) => ({ key, value }))).run();
  const state = (settingRows.find((r) => r.key === SEED_KEY)?.value ?? {}) as SeedState;

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@store.local").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;

  // Access recovery: a new ADMIN_RESET value gives ADMIN_EMAIL admin access with ADMIN_PASSWORD, once
  // per value (the value is remembered, so later runs do not undo a password changed in the admin).
  const adminReset = process.env.ADMIN_RESET?.trim() || undefined;
  if (adminReset && adminReset !== state.adminReset) {
    const problem = adminSetupProblem();
    if (problem) throw new Error(`ADMIN_RESET is set, but ${problem}. ${FIX_HINT}`);
    const existing = await db.select({ id: s.users.id, emailVerifiedAt: s.users.emailVerifiedAt }).from(s.users).where(eq(s.users.email, adminEmail)).get();
    if (existing) {
      await db.update(s.users).set({ role: "admin", passwordHash: hashPassword(adminPassword), emailVerifiedAt: existing.emailVerifiedAt ?? new Date(), updatedAt: new Date() }).where(eq(s.users.id, existing.id)).run();
      await db.delete(s.sessions).where(eq(s.sessions.userId, existing.id)).run();
    } else {
      await db.insert(s.users).values({ email: adminEmail, passwordHash: hashPassword(adminPassword), name: "Store admin", role: "admin", emailVerifiedAt: new Date() }).run();
    }
    log(`✓ Admin access reset (ADMIN_RESET=${adminReset}): ${adminEmail} can sign in with ADMIN_PASSWORD`);
  }

  // First admin: only while the store has none, so an admin renamed or removed in the panel stays so.
  if (!(await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.role, "admin")).limit(1).get())) {
    if (await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, adminEmail)).get()) {
      log(`• No admin account, but ${adminEmail} is already registered: set ADMIN_EMAIL to another address to create the first admin.`);
    } else {
      // A local throwaway demo may use the defaults; a store that keeps its data may not.
      const problem = opts.hosted || process.env.NEXT_PUBLIC_DEMO_MODE === "false" ? adminSetupProblem() : null;
      if (problem) throw new Error(`Cannot create the store's first admin: ${problem}. ${FIX_HINT}`);
      await db.insert(s.users).values({ email: adminEmail, passwordHash: hashPassword(adminPassword), name: "Store admin", role: "admin", emailVerifiedAt: new Date() }).run();
      log(`✓ Admin account created: ${adminEmail}`);
    }
  }

  // Demo catalogue: once, on an empty store (an emptied store does not get it back).
  let demo = !!state.demo;
  if (opts.demo && !demo) {
    const hasProducts = await db.select({ id: s.products.id }).from(s.products).limit(1).get();
    if (hasProducts) {
      log("• Catalog already present — skipping demo data (use `npm run db:reset` to start over).");
    } else {
      await runBatch(db, demoStatements(db));
      log(`✓ Demo catalog: ${demoCategories.length} categories, ${demoBrands.length} brands, ${demoProducts.length} products, ${demoPosts.length} articles`);
    }
    demo = true;
  }
  const storeProducts = await seedStoreCatalog(db, new Set(state.storeProducts), log);
  const prices = await seedStorePrices(db, state.prices ?? {}, log);

  // Categories the store does not sell yet: each hidden once, so one an admin shows again stays visible.
  const hiddenBefore = new Set(state.hiddenCategories ?? []);
  const toHide = storeHiddenCategories.filter((slug) => !hiddenBefore.has(slug));
  if (toHide.length) {
    const rows = await db.update(s.categories).set({ visible: false, updatedAt: new Date() }).where(and(inArray(s.categories.slug, toHide), eq(s.categories.visible, true))).returning({ slug: s.categories.slug }).all();
    if (rows.length) log(`✓ Categories hidden (not sold yet; Admin → Categories shows them again): ${rows.map((r) => r.slug).join(", ")}`);
  }
  const hiddenCategories = [...hiddenBefore, ...toHide];

  // Categories the store now sells again: each shown once, so one an admin hides afterwards stays hidden.
  const shownBefore = new Set(state.shownCategories ?? []);
  const toShow = storeShownCategories.filter((slug) => !shownBefore.has(slug));
  if (toShow.length) {
    const rows = await db.update(s.categories).set({ visible: true, updatedAt: new Date() }).where(and(inArray(s.categories.slug, toShow), eq(s.categories.visible, false))).returning({ slug: s.categories.slug }).all();
    if (rows.length) log(`✓ Categories shown again (the store sells them now): ${rows.map((r) => r.slug).join(", ")}`);
  }
  const shownCategories = [...shownBefore, ...toShow];

  // Demo category texts that promise more than the store sells: replaced while still the demo text.
  for (const [slug, change] of Object.entries(storeCategoryTexts)) {
    const def = demoCategories.find((c) => c.slug === slug);
    const row = await db.select({ id: s.categories.id, description: s.categories.description }).from(s.categories).where(eq(s.categories.slug, slug)).get();
    const ours = [def?.description, ...(change.previous ?? [])].map((t) => JSON.stringify(t ?? null));
    if (def && row && ours.includes(JSON.stringify(row.description ?? null))) {
      await db.update(s.categories).set({ description: change.description, updatedAt: new Date() }).where(eq(s.categories.id, row.id)).run();
      log(`✓ Category text updated: ${slug}`);
    }
  }

  // Once the store has its own products, the demo catalogue gives way: demo products are archived, demo
  // articles go back to draft, and demo category texts that no longer fit are updated. Once only, so
  // anything an admin brings back (Admin → Products / Journal) stays.
  let demoRetired = !!state.demoRetired;
  if (!demoRetired && (await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.isDemo, false)).limit(1).get())) {
    const now = new Date();
    const products = await db.update(s.products).set({ status: "archived", updatedAt: now }).where(and(eq(s.products.isDemo, true), eq(s.products.status, "active"))).returning({ id: s.products.id }).all();
    const posts = await db.update(s.posts).set({ status: "draft", updatedAt: now }).where(and(eq(s.posts.isDemo, true), eq(s.posts.status, "published"))).returning({ id: s.posts.id }).all();
    const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const changed: string[] = [];
    for (const [slug, change] of Object.entries(storeCategoryChanges)) {
      const def = demoCategories.find((c) => c.slug === slug);
      const row = await db.select().from(s.categories).where(eq(s.categories.slug, slug)).get();
      if (!def || !row) continue;
      const set: Partial<typeof s.categories.$inferInsert> = {};
      if (change.name && same(row.name, def.name)) set.name = change.name;
      if (change.description && same(row.description, def.description)) set.description = change.description;
      if (change.filters && same(row.filters, def.filters)) set.filters = change.filters;
      if (Object.keys(set).length) {
        await db.update(s.categories).set({ ...set, updatedAt: now }).where(eq(s.categories.id, row.id)).run();
        changed.push(slug);
      }
    }
    log(`✓ Demo catalogue retired: ${products.length} demo products archived, ${posts.length} demo articles set to draft${changed.length ? `, category texts updated: ${changed.join(", ")}` : ""}`);
    demoRetired = true;
  }

  const next: SeedState = { demo, storeProducts, adminReset: adminReset ?? state.adminReset, hiddenCategories, shownCategories, demoRetired, prices };
  if (JSON.stringify(next) !== JSON.stringify({ demo: !!state.demo, storeProducts: state.storeProducts ?? [], adminReset: state.adminReset, hiddenCategories: state.hiddenCategories ?? [], shownCategories: state.shownCategories ?? [], demoRetired: !!state.demoRetired, prices: state.prices ?? {} })) {
    await db.insert(s.settings).values({ key: SEED_KEY, value: next }).onConflictDoUpdate({ target: s.settings.key, set: { value: next } }).run();
  }
  log("✓ Seed complete");
}
