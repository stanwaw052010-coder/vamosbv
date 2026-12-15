"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ShoppingBag, Truck, MapPin, ShieldCheck, Info, MessageCircle } from "lucide-react";
import { isPriceOnRequest, type ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useRecent, useUI } from "@/lib/store/client";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Rating";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { Button, ButtonLink } from "@/components/ui/Button";
import { WishlistButton } from "./WishlistButton";
import { CompareButton } from "./CompareButton";
import { cn } from "@/lib/cn";

export type DeliveryInfo = { freeThreshold: number | null; eta: string | null; confirmed: boolean; payLater?: boolean };
type Colourway = { slug: string; colorHex: string | null; colorName: string | null; current: boolean };

export function BuyBox({ product: p, colourways, delivery }: { product: ProductSummary; colourways: Colourway[]; delivery: DeliveryInfo }) {
  const { d, fmt, money, href } = useI18n();
  const add = useCart((s) => s.add);
  const toast = useUI((s) => s.toast);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const push = useRecent((s) => s.push);
  const hasOptions = !!p.optionKey && p.variants.length > 1;
  const firstAvailable = p.variants.find((v) => v.stock > 0);
  const [variantId, setVariantId] = useState<number | null>(hasOptions ? null : (firstAvailable?.id ?? p.variants[0]?.id ?? null));
  const [qty, setQty] = useState(1);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => push(p.id), [p.id, push]);
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const variant = p.variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.price ?? p.price;
  const compareAt = variant ? variant.compareAtPrice : p.compareAtPrice;
  const stock = variant?.stock ?? p.stock;
  // No price set: the product is shown, customers ask the store instead of buying online.
  const onRequest = isPriceOnRequest(p);
  const askHref = href(`/contact?product=${encodeURIComponent(p.slug)}`);
  // Price on request, but the sizes in stock are known (e.g. a racket's grip sizes): list them.
  const showsStock = onRequest && !!p.optionKey && p.variants.some((v) => v.stock > 0);
  const soldOut = !onRequest && p.stock <= 0;
  const optionName = (p.optionLabel ?? "").toLowerCase();

  const onAdd = () => {
    if (!variant) {
      setError(true);
      document.getElementById("option-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (variant.stock <= 0) return;
    add(
      {
        variantId: variant.id,
        productId: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        image: p.images[0] ?? "",
        optionLabel: hasOptions ? variant.label : null,
        optionName: p.optionLabel,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice,
        maxStock: variant.stock,
      },
      qty,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
    toast({ message: d.toast.addedToCart, image: p.images[0], action: { label: d.toast.view, onClick: () => setCartOpen(true) } });
  };

  const addLabel = soldOut ? d.product.soldOut : variant && variant.stock <= 0 ? d.product.outOfStock : d.product.addToCart;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <Link href={href(`/shop?brand=${p.brandSlug}`)} className="t-eyebrow text-court-600 hover:text-court-900">
          {p.brand}
        </Link>
        {p.isDemo && <span className="t-label rounded-full border border-dashed border-line-strong px-2.5 py-1 text-ink-mute" title={d.common.demoProduct}>{d.common.demo}</span>}
      </div>
      <h1 className="t-heading mt-3 text-[clamp(2rem,3.4vw,3rem)]">{p.name}</h1>
      {p.tagline && <p className="mt-3 text-[1.0625rem] text-ink-soft">{p.tagline}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Price price={price} compareAt={compareAt} from={!variant && p.priceVaries} size="lg" showSaving />
        {p.reviewCount > 0 && p.rating != null && (
          <a href="#reviews" className="flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
            <Stars value={p.rating} className="text-court-700" />
            <span className="tabular">{p.rating.toFixed(1)}</span>
            <span className="text-ink-mute">({p.reviewCount})</span>
          </a>
        )}
      </div>
      {!onRequest && <p className="mt-1.5 text-xs text-ink-mute">{d.product.vatIncluded}</p>}

      {colourways.length > 1 && (
        <div className="mt-8">
          <p className="text-sm">
            <span className="text-ink-mute">{d.product.colour}:</span> {p.colorName}
          </p>
          <ul className="mt-3 flex gap-2.5">
            {colourways.map((c) => (
              <li key={c.slug}>
                <Link
                  href={href(`/product/${c.slug}`)}
                  aria-current={c.current ? "true" : undefined}
                  title={c.colorName ?? undefined}
                  className={cn("block h-9 w-9 rounded-full border border-line-strong transition-transform hover:scale-110", c.current && "ring-2 ring-court-900 ring-offset-2 ring-offset-chalk")}
                  style={{ background: c.colorHex ?? "#ccc" }}
                >
                  <span className="sr-only">{c.colorName}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showsStock && (
        // Price on request: no picker, but say which sizes the store has (e.g. grip sizes of a racket).
        <div className="mt-8">
          <p className="text-sm text-ink-mute">{fmt(d.product.optionsInStock, { name: p.optionLabel ?? "" })}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {p.variants
              .filter((v) => v.stock > 0)
              .map((v) => (
                <li key={v.id} className="flex h-10 min-w-[3.5rem] items-center justify-center rounded-[6px] border border-line-strong bg-paper px-3 text-sm tabular">
                  {v.label}
                </li>
              ))}
          </ul>
        </div>
      )}

      {hasOptions && !onRequest && (
        <fieldset id="option-picker" className="mt-8">
          <legend className="flex w-full items-center justify-between text-sm">
            <span>
              <span className="text-ink-mute">{p.optionLabel}:</span> {variant?.label ?? "—"}
            </span>
          </legend>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
            {p.variants.map((v) => {
              const out = v.stock <= 0;
              const on = v.id === variantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVariantId(v.id);
                    setError(false);
                    setQty((q) => Math.min(q, Math.max(1, v.stock)));
                  }}
                  aria-pressed={on}
                  aria-label={`${v.label}${out ? ` — ${d.product.soldOut}` : ""}`}
                  className={cn(
                    "relative h-12 overflow-hidden rounded-[6px] border text-sm tabular transition-colors",
                    on ? "border-court-900 bg-court-900 text-chalk" : "border-line-strong bg-paper hover:border-ink",
                    out && !on && "text-ink-mute",
                  )}
                >
                  {v.label}
                  {out && <span aria-hidden className={cn("absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),currentColor_50%,transparent_calc(50%+0.5px))] opacity-40")} />}
                </button>
              );
            })}
          </div>
          <AnimatePresence>
            {error && (
              <motion.p role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2.5 text-sm text-clay">
                {fmt(d.product.chooseOption, { name: optionName })}
              </motion.p>
            )}
          </AnimatePresence>
        </fieldset>
      )}

      <div className="mt-6 min-h-6 text-sm">
        {onRequest ? (
          <span className="flex items-start gap-2 text-court-700"><Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />{showsStock ? d.product.onRequestPriceNote : d.product.onRequestNote}</span>
        ) : soldOut ? (
          <span className="flex items-center gap-2 text-clay"><span className="h-2 w-2 rounded-full bg-clay" />{d.product.soldOut}</span>
        ) : variant && variant.stock <= 0 ? (
          <span className="flex items-center gap-2 text-clay"><span className="h-2 w-2 rounded-full bg-clay" />{d.product.outOfStock}</span>
        ) : variant && variant.stock <= 5 ? (
          <span className="flex items-center gap-2 text-clay-deep"><span className="h-2 w-2 animate-pulse rounded-full bg-clay" />{fmt(d.product.lowStock, { n: variant.stock })}</span>
        ) : (
          <span className="flex items-center gap-2 text-court-700"><span className="h-2 w-2 rounded-full bg-court-500" />{d.product.inStock}</span>
        )}
      </div>

      {onRequest ? (
        <div ref={buyRef} className="mt-4 flex gap-2.5">
          <ButtonLink href={askHref} size="lg" className="flex-1">
            <MessageCircle className="h-[18px] w-[18px]" strokeWidth={1.6} />
            {d.product.askPrice}
          </ButtonLink>
          <WishlistButton productId={p.id} name={p.name} className="h-[3.25rem] w-[3.25rem] shrink-0 rounded-full border border-line-strong hover:border-ink" />
        </div>
      ) : (
      <div ref={buyRef} className="mt-4 flex gap-2.5">
        <QtyStepper value={qty} max={Math.max(1, stock)} onChange={(n) => setQty(Math.max(1, Math.min(n, Math.max(1, stock))))} className="h-[3.25rem] shrink-0" />
        <Button size="lg" onClick={onAdd} disabled={soldOut || (!!variant && variant.stock <= 0)} className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={added ? "ok" : "add"} className="flex items-center gap-2.5" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.2 }}>
              {added ? <Check className="h-[18px] w-[18px] text-optic" /> : <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />}
              {added ? d.product.added : addLabel}
            </motion.span>
          </AnimatePresence>
        </Button>
        <WishlistButton productId={p.id} name={p.name} className="h-[3.25rem] w-[3.25rem] shrink-0 rounded-full border border-line-strong hover:border-ink" />
      </div>
      )}
      <div className="mt-4 flex items-center gap-6">
        <CompareButton productId={p.id} className="text-ink-soft hover:text-ink" />
        <span className="font-mono text-[0.6875rem] text-ink-mute">
          {d.product.sku} {variant?.sku ?? p.sku}
        </span>
      </div>

      <ul className="mt-8 divide-y divide-line rounded-[8px] border border-line bg-paper text-sm">
        {delivery.freeThreshold != null && (
          <li className="flex items-start gap-3 px-4 py-3.5">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-court-600" strokeWidth={1.6} />
            <span>
              <span className="font-medium">{fmt(d.product.freeShippingOver, { amount: money(delivery.freeThreshold) })}</span>
              {delivery.eta && <span className="block text-ink-mute">{fmt(d.product.deliveryTime, { eta: delivery.eta })}</span>}
              {!delivery.confirmed && <span className="mt-1 block text-xs text-ink-mute">{d.delivery.demoRates}</span>}
            </span>
          </li>
        )}
        <li className="flex items-start gap-3 px-4 py-3.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-court-600" strokeWidth={1.6} />
          <span>{d.product.pickupPoints}</span>
        </li>
        <li className="flex items-start gap-3 px-4 py-3.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-court-600" strokeWidth={1.6} />
          <span>{delivery.payLater ? d.product.payLater : d.product.securePayment}</span>
        </li>
        {p.isDemo && (
          <li className="flex items-start gap-3 px-4 py-3.5 text-ink-mute">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
            <span>{d.common.demoProduct}</span>
          </li>
        )}
      </ul>

      {/* Sticky purchase bar (mobile + desktop once the main button scrolls away) */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-chalk/[0.97] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="container-x flex items-center gap-3 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.images[0] && <img src={p.images[0]} alt="" className="hidden h-12 w-10 rounded-[4px] bg-sand object-cover sm:block" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="text-sm tabular text-ink-soft">
                  {onRequest ? d.product.priceOnRequest : money(price)}
                  {variant && hasOptions && <span className="text-ink-mute"> · {variant.label}</span>}
                </p>
              </div>
              {onRequest ? (
                <ButtonLink href={askHref} className="shrink-0">{d.product.askPrice}</ButtonLink>
              ) : (
                <Button onClick={onAdd} disabled={soldOut || (!!variant && variant.stock <= 0)} className="shrink-0">
                  {variant || !hasOptions ? addLabel : fmt(d.product.selectOption, { name: optionName })}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
