import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowDown, ArrowUp, Star, Trash2 } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { attributeMeta, brandOptions, categoryOptions } from "@/lib/admin/catalog";
import { fromCents } from "@/lib/admin/forms";
import { AdminPage, Card, Flash } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { ProductForm } from "@/components/admin/ProductForm";
import { deleteProduct, imageAction, uploadProductImages } from "@/app/admin/actions/products";

export const metadata: Metadata = { title: "Редактирование товара" };

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireStaff();
  const p = await db.select().from(s.products).where(eq(s.products.id, Number((await params).id))).get();
  if (!p) notFound();
  const sp = await searchParams;
  const variants = await db.select().from(s.productVariants).where(eq(s.productVariants.productId, p.id)).orderBy(asc(s.productVariants.position)).all();
  const images = await db.select().from(s.productImages).where(eq(s.productImages.productId, p.id)).orderBy(asc(s.productImages.position), asc(s.productImages.id)).all();
  const brand = await db.select({ name: s.brands.name }).from(s.brands).where(eq(s.brands.id, p.brandId)).get();
  return (
    <AdminPage
      title={p.name}
      description={brand ? `Бренд: ${brand.name}` : undefined}
      back={{ href: "/admin/products", label: "Товары" }}
      actions={p.status === "active" ? <a href={`/ru/product/${p.slug}`} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">Открыть на сайте ↗</a> : null}
    >
      <Flash sp={sp} />
      <ProductForm
        brands={await brandOptions()}
        categories={await categoryOptions()}
        attributes={attributeMeta()}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          brandId: p.brandId,
          categoryId: p.categoryId,
          status: p.status,
          featured: p.featured,
          isNew: p.isNew,
          // Imported products without a known price are stored as 0: show an empty field so it must be filled in.
          price: p.price ? fromCents(p.price) : "",
          compareAtPrice: fromCents(p.compareAtPrice),
          stringingPrice: fromCents(p.stringingPrice),
          tagline: p.tagline,
          description: p.description,
          optionKey: p.optionKey ?? "",
          colorName: p.colorName ?? "",
          colorHex: p.colorHex ?? "",
          styleGroup: p.styleGroup ?? "",
          specs: Object.entries(p.specs).map(([key, val]) => ({ key, value: Array.isArray(val) ? val.join(", ") : String(val) })),
          variants: variants.map((v) => ({ id: v.id, optionValue: v.optionValue ?? "", sku: v.sku, price: fromCents(v.price), stock: String(v.stock) })),
          isDemo: p.isDemo,
        }}
      />

      <div id="images" className="mt-6 scroll-mt-6">
        <Card title={`Фото · ${images.length}`} description="Первое фото — главное. JPG, PNG, WebP или AVIF до 15 МБ — автоматически переводятся в WebP.">
          {images.length > 0 && (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {images.map((img, i) => (
                <li key={img.id} className="overflow-hidden rounded-[8px] border border-line bg-chalk">
                  <div className="relative aspect-[4/5] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.alt ?? ""} className="h-full w-full object-contain" loading="lazy" />
                    {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-court-900 px-2 py-0.5 text-[0.6875rem] text-chalk">Главное</span>}
                    {img.url.startsWith("/demo/") && <span className="absolute right-2 top-2 rounded-full bg-optic px-2 py-0.5 text-[0.6875rem] text-court-950">демо</span>}
                  </div>
                  <form action={imageAction} className="space-y-2 p-2">
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="imageId" value={img.id} />
                    <input name="alt" defaultValue={img.alt ?? ""} placeholder="Описание фото (alt)" className="field !px-2 !py-1.5 text-xs" aria-label="Описание фото (alt)" />
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex gap-0.5">
                        <button name="op" value="first" disabled={i === 0} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" title="Сделать главным" aria-label="Сделать главным"><Star className="h-3.5 w-3.5" /></button>
                        <button name="op" value="up" disabled={i === 0} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" aria-label="Переместить выше"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button name="op" value="down" disabled={i === images.length - 1} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" aria-label="Переместить ниже"><ArrowDown className="h-3.5 w-3.5" /></button>
                      </span>
                      <span className="flex gap-0.5">
                        <button name="op" value="alt" className="rounded-[5px] px-2 py-1 text-xs text-ink-soft hover:bg-sand">Сохранить</button>
                        <button name="op" value="delete" className="rounded-[5px] p-1.5 text-ink-mute hover:bg-clay-soft hover:text-clay" aria-label="Удалить фото"><Trash2 className="h-3.5 w-3.5" /></button>
                      </span>
                    </div>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={uploadProductImages} className="mt-5 flex flex-wrap items-center gap-4 rounded-[8px] border border-dashed border-line-strong p-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-court-900 file:px-4 file:py-2 file:text-sm file:text-chalk" aria-label="Выбрать фото" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="white" defaultChecked className="h-4 w-4 accent-court-900" /> Поместить на белый фон 4:5</label>
            <Submit size="sm">Загрузить</Submit>
          </form>
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Опасная зона">
          <form action={deleteProduct} className="flex flex-wrap items-center justify-between gap-3">
            <input type="hidden" name="id" value={p.id} />
            <p className="text-sm text-ink-mute">Удаление стирает товар, его варианты, фото и отзывы. Товары, которые есть в заказах, вместо удаления переносятся в архив.</p>
            <Submit variant="outline" size="sm" confirm="Удалить этот товар навсегда?">Удалить товар</Submit>
          </form>
        </Card>
      </div>
    </AdminPage>
  );
}
