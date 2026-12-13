"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Scale, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useCompare, useHydrated, useCart, useUI } from "@/lib/store/client";
import { attrLabel, formatAttrValue, specOrder } from "@/lib/catalog/attributes";
import { isPriceOnRequest, type ProductSummary } from "@/lib/catalog/types";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Rating";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProductImage } from "@/components/product/ProductImage";
import { useProducts } from "./useProducts";
import { cn } from "@/lib/cn";

const HIDDEN = new Set(["colorFamily", "productType"]);
const rank = (k: string) => (specOrder.includes(k) ? specOrder.indexOf(k) : 999);

export function CompareView() {
  const { d, href, locale } = useI18n();
  const hydrated = useHydrated();
  const ids = useCompare((s) => s.ids);
  const remove = useCompare((s) => s.remove);
  const clear = useCompare((s) => s.clear);
  const { products, loading } = useProducts(ids, locale, hydrated);
  const [diffOnly, setDiffOnly] = useState(false);

  if (!hydrated || (loading && ids.length)) return <div className="container-x h-96 animate-pulse rounded-[8px] bg-sand/60" />;
  if (!products.length)
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-sand">
          <Scale className="h-8 w-8 text-ink-soft" strokeWidth={1.4} />
        </span>
        <p className="mt-6 text-lg font-medium">{d.compare.empty}</p>
        <p className="mt-2 max-w-xs text-sm text-ink-mute">{d.compare.emptyHint}</p>
        <ButtonLink href={href("/shop/rackets")} className="mt-8" arrow>
          {d.cart.continue}
        </ButtonLink>
      </div>
    );

  const mixed = new Set(products.map((p) => p.topCategorySlug)).size > 1;
  const keys = [...new Set(products.flatMap((p) => Object.keys(p.specs)))]
    .filter((k) => !HIDDEN.has(k))
    .sort((a, b) => rank(a) - rank(b));
  const fmtSpec = (p: ProductSummary, k: string) => (p.specs[k] == null || p.specs[k] === "" ? "—" : formatAttrValue(k, p.specs[k], locale));
  const rows: { label: string; cells: React.ReactNode[]; raw: string[] }[] = [
    { label: d.compare.brand, cells: products.map((p) => p.brand), raw: products.map((p) => p.brand) },
    {
      label: d.compare.rating,
      cells: products.map((p) => (p.rating != null ? <span className="inline-flex items-center gap-2"><Stars value={p.rating} className="text-court-700" />{p.rating.toFixed(1)}</span> : "—")),
      raw: products.map((p) => String(p.rating ?? "")),
    },
    {
      label: d.compare.availability,
      cells: products.map((p) => (p.stock > 0 ? <span className="text-court-700">{d.product.inStock}</span> : <span className="text-clay">{d.product.soldOut}</span>)),
      raw: products.map((p) => String(p.stock > 0)),
    },
    ...keys.map((k) => ({ label: attrLabel(k, locale), cells: products.map((p) => fmtSpec(p, k)), raw: products.map((p) => fmtSpec(p, k)) })),
  ];
  const visible = diffOnly ? rows.filter((r) => new Set(r.raw).size > 1) : rows;
  const cols = `minmax(8rem,0.8fr) repeat(${products.length}, minmax(12rem,18rem))`;

  return (
    <div className="container-x pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="peer sr-only" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
          <span className="relative h-6 w-10 rounded-full bg-line-strong transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-paper after:shadow after:transition-transform peer-checked:bg-court-700 peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-court-600" />
          {d.compare.differences}
        </label>
        <button type="button" onClick={clear} className="text-sm font-medium underline-offset-4 hover:underline">
          {d.compare.clear}
        </button>
      </div>
      {mixed && <p className="mb-6 rounded-[6px] bg-optic-soft px-4 py-3 text-sm text-court-900">{d.compare.mixed}</p>}
      <div className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]">
        <div role="table" aria-label={d.compare.title} className="min-w-max">
          <div role="row" className="grid gap-4 pb-6" style={{ gridTemplateColumns: cols }}>
            <div role="columnheader"><span className="sr-only">{d.compare.title}</span></div>
            <AnimatePresence initial={false}>
              {products.map((p) => (
                <motion.div role="columnheader" key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
                  <Link href={href(`/product/${p.slug}`)} className="group block">
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-[6px] bg-sand">
                      {p.images[0] && <ProductImage src={p.images[0]} alt={p.name} sizes="240px" className="transition-transform duration-700 group-hover:scale-105" />}
                    </span>
                    <span className="t-label mt-3 block text-ink-mute">{p.brand}</span>
                    <span className="mt-1 block font-medium">{p.name}</span>
                  </Link>
                  <div className="mt-1"><Price price={p.price} compareAt={p.compareAtPrice} from={p.priceVaries} /></div>
                  <AddButton p={p} />
                  <button type="button" onClick={() => remove(p.id)} aria-label={`${d.product.removeFromCompare}: ${p.name}`} className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-paper/90 backdrop-blur hover:bg-paper">
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {visible.map((r, i) => (
            <div role="row" key={r.label} className={cn("grid gap-4 border-t border-line py-3.5 text-[0.9375rem]", i % 2 === 1 && "bg-paper/60")} style={{ gridTemplateColumns: cols }}>
              <div role="rowheader" className="text-ink-mute">{r.label}</div>
              {r.cells.map((c, j) => (
                <div role="cell" key={j} className="font-medium tabular">
                  {c}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AddButton({ p }: { p: ProductSummary }) {
  const { d, href } = useI18n();
  const add = useCart((s) => s.add);
  const toast = useUI((s) => s.toast);
  const single = p.variants.length === 1 && !p.optionKey;
  if (isPriceOnRequest(p))
    return (
      <ButtonLink href={href(`/contact?product=${encodeURIComponent(p.slug)}`)} variant="outline" size="sm" className="mt-3">
        {d.product.askPrice}
      </ButtonLink>
    );
  if (p.stock <= 0) return <p className="mt-3 text-sm text-clay">{d.product.soldOut}</p>;
  if (!single)
    return (
      <ButtonLink href={href(`/product/${p.slug}`)} variant="outline" size="sm" className="mt-3">
        {d.product.viewProduct}
      </ButtonLink>
    );
  const v = p.variants[0];
  return (
    <Button
      size="sm"
      className="mt-3"
      onClick={() => {
        add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, brand: p.brand, image: p.images[0] ?? "", optionLabel: null, optionName: null, price: v.price, compareAtPrice: v.compareAtPrice, maxStock: v.stock });
        toast({ message: d.toast.addedToCart, image: p.images[0], action: { label: d.toast.view, onClick: () => useUI.getState().setCartOpen(true) } });
      }}
    >
      {d.product.addToCart}
    </Button>
  );
}
