"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { isPriceOnRequest, type ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useUI } from "@/lib/store/client";
import { Price } from "@/components/ui/Price";
import { Badge } from "@/components/ui/Badge";
import { Stars } from "@/components/ui/Rating";
import { ProductImage } from "./ProductImage";
import { WishlistButton } from "./WishlistButton";
import { cn } from "@/lib/cn";

export function ProductCard({ product: p, priority, className, sizes }: { product: ProductSummary; priority?: boolean; className?: string; sizes?: string }) {
  const { d, href, fmt } = useI18n();
  const add = useCart((s) => s.add);
  const toast = useUI((s) => s.toast);
  const [picking, setPicking] = useState(false);
  const onRequest = isPriceOnRequest(p);
  // Price-on-request products have no stock count to show; the store answers about availability.
  const soldOut = !onRequest && p.stock <= 0;
  const url = href(`/product/${p.slug}`);
  const pct = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const options = p.optionKey ? p.variants : [];

  const addVariant = (variantId: number) => {
    const v = p.variants.find((x) => x.id === variantId);
    if (!v || v.stock <= 0) return;
    add({
      variantId: v.id,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      image: p.images[0] ?? "",
      optionLabel: p.optionKey ? v.label : null,
      optionName: p.optionLabel,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      maxStock: v.stock,
    });
    setPicking(false);
    toast({ message: d.toast.addedToCart, image: p.images[0], action: { label: d.toast.view, onClick: () => useUI.getState().setCartOpen(true) } });
  };

  return (
    <article className={cn("group/card relative flex flex-col", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-sand" onMouseLeave={() => setPicking(false)}>
        <Link href={url} className="absolute inset-0 z-[1]" aria-label={`${p.brand} ${p.name}`} tabIndex={-1} />
        {p.images[0] && (
          <ProductImage
            src={p.images[0]}
            alt={p.name}
            priority={priority}
            sizes={sizes}
            className="transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover/card:scale-[1.04]"
          />
        )}
        {p.images[1] && (
          <ProductImage
            src={p.images[1]}
            alt=""
            sizes={sizes}
            className="opacity-0 transition-opacity duration-700 ease-[var(--ease-out-expo)] group-hover/card:opacity-100 motion-reduce:hidden"
          />
        )}
        <div className="pointer-events-none absolute left-3 top-3 z-[2] flex flex-col items-start gap-1.5">
          {soldOut ? <Badge tone="neutral">{d.product.soldOut}</Badge> : null}
          {!soldOut && pct > 0 && <Badge tone="sale">−{pct}%</Badge>}
          {!soldOut && p.isNew && <Badge tone="new">{d.product.new}</Badge>}
        </div>
        <WishlistButton
          productId={p.id}
          name={p.name}
          className="absolute right-3 top-3 z-[2] h-9 w-9 rounded-full bg-paper/85 text-ink backdrop-blur transition hover:bg-paper"
        />
        {!soldOut && !onRequest && (
          <div className="absolute inset-x-3 bottom-3 z-[2] hidden translate-y-3 opacity-0 transition-all duration-500 ease-[var(--ease-out-expo)] group-hover/card:translate-y-0 group-hover/card:opacity-100 group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100 md:block">
            {options.length && picking ? (
              <div className="rounded-[6px] bg-paper/95 p-2.5 shadow-[0_10px_30px_-12px_rgb(22_41_31/0.35)] backdrop-blur">
                <p className="t-label mb-2 px-0.5 text-ink-mute">{fmt(d.product.selectOption, { name: (p.optionLabel ?? "").toLowerCase() })}</p>
                <div className="flex flex-wrap gap-1.5">
                  {options.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock <= 0}
                      onClick={() => addVariant(v.id)}
                      className="h-8 min-w-10 rounded-full border border-line-strong px-2.5 text-xs tabular transition hover:border-ink hover:bg-ink hover:text-chalk disabled:cursor-not-allowed disabled:border-line disabled:text-ink-mute/60 disabled:line-through"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => (options.length ? setPicking(true) : addVariant(p.variants[0].id))}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-paper/95 text-sm font-medium text-ink shadow-[0_10px_30px_-12px_rgb(22_41_31/0.35)] backdrop-blur transition hover:bg-court-900 hover:text-chalk"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                {d.product.quickAdd}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="mt-3.5 flex flex-1 flex-col gap-1 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className="t-label truncate text-ink-mute">{p.brand}</p>
          {p.colorHex && <span className="h-3 w-3 shrink-0 rounded-full border border-line-strong" style={{ background: p.colorHex }} title={p.colorName ?? undefined} />}
        </div>
        <h3 className="text-[0.9375rem] font-medium leading-snug tracking-[-0.01em]">
          <Link href={url} className="after:absolute after:inset-0 after:z-0 focus-visible:outline-none">
            {p.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Price price={p.price} compareAt={p.compareAtPrice} from={p.priceVaries} />
          {p.rating !== null && (
            <span className="flex items-center gap-1 text-xs text-ink-soft">
              <Stars value={p.rating} size={11} className="text-court-700" />
              <span className="tabular">({p.reviewCount})</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
