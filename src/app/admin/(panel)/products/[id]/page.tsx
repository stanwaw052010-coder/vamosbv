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

export const metadata: Metadata = { title: "Edit product" };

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
      description={brand ? `Brand: ${brand.name}` : undefined}
      back={{ href: "/admin/products", label: "Products" }}
      actions={p.status === "active" ? <a href={`/en/product/${p.slug}`} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">View in store ↗</a> : null}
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
        <Card title={`Images · ${images.length}`} description="The first image is the main photo. JPG, PNG, WebP or AVIF up to 15 MB — converted to WebP automatically.">
          {images.length > 0 && (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {images.map((img, i) => (
                <li key={img.id} className="overflow-hidden rounded-[8px] border border-line bg-chalk">
                  <div className="relative aspect-[4/5] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.alt ?? ""} className="h-full w-full object-contain" loading="lazy" />
                    {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-court-900 px-2 py-0.5 text-[0.6875rem] text-chalk">Main</span>}
                    {img.url.startsWith("/demo/") && <span className="absolute right-2 top-2 rounded-full bg-optic px-2 py-0.5 text-[0.6875rem] text-court-950">demo</span>}
                  </div>
                  <form action={imageAction} className="space-y-2 p-2">
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="imageId" value={img.id} />
                    <input name="alt" defaultValue={img.alt ?? ""} placeholder="Alt text" className="field !px-2 !py-1.5 text-xs" aria-label="Alt text" />
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex gap-0.5">
                        <button name="op" value="first" disabled={i === 0} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" title="Make main image" aria-label="Make main image"><Star className="h-3.5 w-3.5" /></button>
                        <button name="op" value="up" disabled={i === 0} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" aria-label="Move earlier"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button name="op" value="down" disabled={i === images.length - 1} className="rounded-[5px] p-1.5 text-ink-mute hover:bg-sand hover:text-ink disabled:opacity-30" aria-label="Move later"><ArrowDown className="h-3.5 w-3.5" /></button>
                      </span>
                      <span className="flex gap-0.5">
                        <button name="op" value="alt" className="rounded-[5px] px-2 py-1 text-xs text-ink-soft hover:bg-sand">Save</button>
                        <button name="op" value="delete" className="rounded-[5px] p-1.5 text-ink-mute hover:bg-clay-soft hover:text-clay" aria-label="Delete image"><Trash2 className="h-3.5 w-3.5" /></button>
                      </span>
                    </div>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={uploadProductImages} className="mt-5 flex flex-wrap items-center gap-4 rounded-[8px] border border-dashed border-line-strong p-4">
            <input type="hidden" name="id" value={p.id} />
            <input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-court-900 file:px-4 file:py-2 file:text-sm file:text-chalk" aria-label="Choose images" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="white" defaultChecked className="h-4 w-4 accent-court-900" /> Place on white 4:5 canvas</label>
            <Submit size="sm">Upload</Submit>
          </form>
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Danger zone">
          <form action={deleteProduct} className="flex flex-wrap items-center justify-between gap-3">
            <input type="hidden" name="id" value={p.id} />
            <p className="text-sm text-ink-mute">Deleting removes the product, its variants, images and reviews. Products that appear in orders are archived instead.</p>
            <Submit variant="outline" size="sm" confirm="Delete this product permanently?">Delete product</Submit>
          </form>
        </Card>
      </div>
    </AdminPage>
  );
}
