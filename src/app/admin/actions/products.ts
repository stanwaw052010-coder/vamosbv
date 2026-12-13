"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, count, eq, inArray, ne, notInArray } from "drizzle-orm";
import { z } from "zod";
import { PRODUCT_STATUS_LABEL } from "@/components/admin/ui";
import { batch, db, schema as s } from "@/lib/db";
import type { SpecValue } from "@/lib/db/schema";
import { requireStaff } from "@/lib/auth/session";
import { readLocalized, slugify, toCents } from "@/lib/admin/forms";
import { deleteUpload, saveImageUpload } from "@/lib/admin/uploads";

export type ProductFormState = { error?: string; fields?: Record<string, string> } | null;

const payloadSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(120),
  sku: z.string().trim().max(64),
  brandId: z.union([z.number().int(), z.literal("")]),
  categoryId: z.union([z.number().int(), z.literal("")]),
  status: z.enum(["active", "draft", "archived"]),
  featured: z.boolean(),
  isNew: z.boolean(),
  price: z.string(),
  compareAtPrice: z.string(),
  stringingPrice: z.string().optional().default(""),
  optionKey: z.string(),
  colorName: z.string().trim().max(40),
  colorHex: z.string().trim().max(9),
  styleGroup: z.string().trim().max(60),
  specs: z.array(z.object({ key: z.string().trim().max(40), value: z.string().trim().max(200) })).max(60),
  variants: z.array(z.object({ id: z.number().int().optional(), optionValue: z.string().trim().max(40), sku: z.string().trim().max(64), price: z.string(), stock: z.string() })).min(1).max(80),
});

function parseSpec(v: string): SpecValue {
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v.includes(",")) return v.split(",").map((x) => x.trim()).filter(Boolean);
  return v;
}

export async function saveProduct(_: ProductFormState, form: FormData): Promise<ProductFormState> {
  await requireStaff();
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? ""));
  } catch {
    return { error: "Не удалось прочитать форму. Обновите страницу и попробуйте снова." };
  }
  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) return { error: "Неверно заполнены поля: " + [...new Set(parsed.error.issues.map((i) => i.path.join(".")))].join(", ") };
  const p = parsed.data;
  const fields: Record<string, string> = {};
  // An empty price means "price on request": the product is shown but cannot be bought online.
  const price = p.price.trim() ? toCents(p.price) : 0;
  const compare = p.compareAtPrice.trim() ? toCents(p.compareAtPrice) : null;
  if (price == null || (p.price.trim() && price <= 0)) fields.price = "Введите цену, например 24.95 (или оставьте пустым для «цены по запросу»)";
  if (price === 0 && p.compareAtPrice.trim()) fields.compareAtPrice = "Старая цена указывается только вместе с ценой";
  const stringingPrice = p.stringingPrice.trim() ? toCents(p.stringingPrice) : null;
  if (p.stringingPrice.trim() && (stringingPrice == null || stringingPrice <= 0)) fields.stringingPrice = "Введите цену за ракетку, например 14.95 (или оставьте пустым)";
  if (!fields.compareAtPrice && p.compareAtPrice.trim() && (compare == null || (price != null && compare <= price))) fields.compareAtPrice = "Должна быть выше цены (или оставьте пустым)";
  if (!p.brandId) fields.brandId = "Выберите бренд";
  if (!p.categoryId) fields.categoryId = "Выберите категорию";
  const slug = slugify(p.slug || p.name);
  if (!slug) fields.slug = "Введите адрес (slug)";
  const sku = (p.sku || slug.toUpperCase()).replace(/\s+/g, "-").slice(0, 64);
  if (slug && await db.select({ id: s.products.id }).from(s.products).where(and(eq(s.products.slug, slug), p.id ? ne(s.products.id, p.id) : undefined)).get()) fields.slug = "Этот адрес уже занят другим товаром";
  if (await db.select({ id: s.products.id }).from(s.products).where(and(eq(s.products.sku, sku), p.id ? ne(s.products.id, p.id) : undefined)).get()) fields.sku = "Этот артикул уже занят другим товаром";

  const optionKey = p.optionKey || null;
  const variants = (optionKey ? p.variants : p.variants.slice(0, 1)).map((r, i) => ({
    id: r.id,
    optionValue: optionKey ? r.optionValue || null : null,
    sku: (r.sku || (optionKey && r.optionValue ? `${sku}-${r.optionValue.replace(/[^\w]+/g, "")}` : sku)).slice(0, 64),
    price: r.price.trim() ? toCents(r.price) : null,
    stock: Math.max(0, Math.floor(Number(r.stock) || 0)),
    position: i,
  }));
  if (optionKey && variants.some((r) => !r.optionValue)) fields.variants = "У каждого варианта должно быть значение";
  if (new Set(variants.map((r) => r.sku)).size !== variants.length) fields.variants = "Артикулы вариантов не должны повторяться";
  if (variants.some((r, i) => p.variants[i]?.price.trim() && r.price == null)) fields.variants = "Проверьте цены вариантов";
  const ownIds = variants.map((r) => r.id).filter((x): x is number => !!x);
  for (const r of variants) {
    const clash = await db.select({ id: s.productVariants.id, productId: s.productVariants.productId }).from(s.productVariants).where(eq(s.productVariants.sku, r.sku)).get();
    if (clash && clash.id !== r.id) fields.variants = `Артикул ${r.sku} уже занят другим товаром`;
  }
  if (Object.keys(fields).length) return { fields, error: "Исправьте отмеченные поля." };

  const specs: Record<string, SpecValue> = {};
  for (const r of p.specs) if (r.key && r.value) specs[r.key] = parseSpec(r.value);
  const tagline = readLocalized(form, "tagline");
  const description = readLocalized(form, "description");
  const values = {
    name: p.name,
    slug,
    sku,
    brandId: Number(p.brandId),
    categoryId: Number(p.categoryId),
    status: p.status,
    featured: p.featured,
    isNew: p.isNew,
    price: price!,
    compareAtPrice: compare,
    stringingPrice,
    tagline,
    description,
    optionKey,
    colorName: p.colorName || null,
    colorHex: /^#[0-9a-f]{6}$/i.test(p.colorHex) && p.colorName ? p.colorHex : null,
    styleGroup: p.styleGroup || null,
    specs,
    updatedAt: new Date(),
  };

  const id = await db.transaction(async (tx) => {
    let productId = p.id;
    if (productId) {
      if (!await tx.select({ id: s.products.id }).from(s.products).where(eq(s.products.id, productId)).get()) throw new Error("missing");
      await tx.update(s.products).set(values).where(eq(s.products.id, productId)).run();
      await tx.delete(s.productVariants).where(and(eq(s.productVariants.productId, productId), ownIds.length ? notInArray(s.productVariants.id, ownIds) : undefined)).run();
    } else {
      productId = (await tx.insert(s.products).values({ ...values, isDemo: false }).returning({ id: s.products.id }).get()).id;
    }
    for (const r of variants) {
      const row = { productId: productId!, sku: r.sku, optionValue: r.optionValue, price: r.price, stock: r.stock, position: r.position };
      if (r.id) await tx.update(s.productVariants).set(row).where(and(eq(s.productVariants.id, r.id), eq(s.productVariants.productId, productId!))).run();
      else await tx.insert(s.productVariants).values(row).run();
    }
    return productId!;
  });
  revalidatePath("/", "layout");
  redirect(`/admin/products/${id}?saved=${encodeURIComponent(p.id ? "Товар сохранён." : "Товар создан. Добавьте фото ниже.")}`);
}

export async function deleteProduct(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const used = (await db.select({ n: count() }).from(s.orderItems).where(eq(s.orderItems.productId, id)).get())!.n;
  if (used) {
    await db.update(s.products).set({ status: "archived", updatedAt: new Date() }).where(eq(s.products.id, id)).run();
    redirect(`/admin/products/${id}?saved=${encodeURIComponent("Этот товар есть в заказах, поэтому он перенесён в архив, а не удалён.")}`);
  }
  const images = await db.select().from(s.productImages).where(eq(s.productImages.productId, id)).all();
  // Variants, images, reviews and wishlist entries go with the product (spelled out, as for accounts).
  await batch([
    db.delete(s.productVariants).where(eq(s.productVariants.productId, id)),
    db.delete(s.productImages).where(eq(s.productImages.productId, id)),
    db.delete(s.reviews).where(eq(s.reviews.productId, id)),
    db.delete(s.wishlistItems).where(eq(s.wishlistItems.productId, id)),
    db.delete(s.products).where(eq(s.products.id, id)),
  ]);
  for (const img of images) await deleteUpload(img.url);
  revalidatePath("/", "layout");
  redirect(`/admin/products?saved=${encodeURIComponent("Товар удалён.")}`);
}

export async function uploadProductImages(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const white = form.get("white") === "on";
  if (!files.length) redirect(`/admin/products/${id}?error=${encodeURIComponent("Выберите одно или несколько фото.")}#images`);
  const product = await db.select({ name: s.products.name }).from(s.products).where(eq(s.products.id, id)).get();
  if (!product) redirect("/admin/products");
  const start = (await db.select({ n: count() }).from(s.productImages).where(eq(s.productImages.productId, id)).get())!.n;
  const errors: string[] = [];
  let i = 0;
  for (const f of files) {
    const res = await saveImageUpload(f, `products/${id}`, { whiteCanvas: white });
    if ("error" in res) errors.push(`${f.name}: ${res.error}`);
    else await db.insert(s.productImages).values({ productId: id, url: res.url, alt: product.name, position: start + i++ }).run();
  }
  revalidatePath("/", "layout");
  const q = errors.length ? `error=${encodeURIComponent(errors.join(" · "))}` : `saved=${encodeURIComponent(`Загружено фото: ${i}.`)}`;
  redirect(`/admin/products/${id}?${q}#images`);
}

export async function imageAction(form: FormData) {
  await requireStaff();
  const id = Number(form.get("productId"));
  const imageId = Number(form.get("imageId"));
  const op = String(form.get("op"));
  const all = await db.select().from(s.productImages).where(eq(s.productImages.productId, id)).orderBy(s.productImages.position, s.productImages.id).all();
  const idx = all.findIndex((x) => x.id === imageId);
  if (idx < 0) redirect(`/admin/products/${id}#images`);
  if (op === "delete") {
    await db.delete(s.productImages).where(eq(s.productImages.id, imageId)).run();
    await deleteUpload(all[idx].url);
  } else if (op === "up" || op === "down" || op === "first") {
    const order = [...all];
    const [item] = order.splice(idx, 1);
    const to = op === "first" ? 0 : op === "up" ? Math.max(0, idx - 1) : Math.min(order.length, idx + 1);
    order.splice(to, 0, item);
    await batch(order.map((x, pos) => db.update(s.productImages).set({ position: pos }).where(eq(s.productImages.id, x.id))));
  } else if (op === "alt") {
    await db.update(s.productImages).set({ alt: String(form.get("alt") ?? "").trim().slice(0, 200) || null }).where(eq(s.productImages.id, imageId)).run();
  }
  revalidatePath("/", "layout");
  redirect(`/admin/products/${id}?saved=${encodeURIComponent("Фото обновлены.")}#images`);
}

export async function bulkProductStatus(form: FormData) {
  await requireStaff();
  const ids = form.getAll("ids").map(Number).filter(Boolean);
  const status = z.enum(["active", "draft", "archived"]).parse(form.get("status"));
  if (ids.length) await db.update(s.products).set({ status, updatedAt: new Date() }).where(inArray(s.products.id, ids)).run();
  revalidatePath("/", "layout");
  // Products without a price go live as "price on request" (visible, not buyable online).
  const unpriced = status === "active" && ids.length ? (await db.select({ id: s.products.id }).from(s.products).where(and(inArray(s.products.id, ids), eq(s.products.price, 0))).all()).length : 0;
  const note = unpriced ? ` Без цены (${unpriced}) — показываются как «цена по запросу».` : "";
  redirect(`/admin/products?saved=${encodeURIComponent(`Товаров изменено: ${ids.length} — «${PRODUCT_STATUS_LABEL[status]}».${note}`)}`);
}
