"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useCart, type CartLine } from "@/lib/store/client";
import { Price } from "@/components/ui/Price";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { ProductImage } from "@/components/product/ProductImage";
import { cn } from "@/lib/cn";

export function CartLineItem({ line, onNavigate, size = "md" }: { line: CartLine; onNavigate?: () => void; size?: "sm" | "md" }) {
  const { d, fmt, href } = useI18n();
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const unavailable = line.maxStock <= 0;
  const url = href(`/product/${line.slug}`);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.25 } }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="flex gap-4 py-5"
    >
      <Link href={url} onClick={onNavigate} className={cn("relative shrink-0 overflow-hidden rounded-[4px] bg-sand", size === "sm" ? "h-[6.5rem] w-[5.2rem]" : "h-32 w-[6.4rem] sm:h-40 sm:w-32")}>
        {line.image && <ProductImage src={line.image} alt={line.name} sizes="128px" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="t-label text-ink-mute">{line.brand}</p>
            <Link href={url} onClick={onNavigate} className="mt-1 block truncate text-[0.9375rem] font-medium hover:underline">
              {line.name}
            </Link>
            {line.optionLabel && (
              <p className="mt-0.5 text-[0.8125rem] text-ink-mute">
                {line.optionName}: {line.optionLabel}
              </p>
            )}
          </div>
          <button type="button" onClick={() => remove(line.variantId)} aria-label={fmt(d.cart.remove, { name: line.name })} className="-mr-1.5 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-sand hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          {unavailable ? (
            <span className="text-[0.8125rem] font-medium text-clay">{d.cart.noLongerAvailable}</span>
          ) : (
            <div className="flex flex-col gap-1">
              <QtyStepper size="sm" value={line.qty} max={line.maxStock} onChange={(n) => setQty(line.variantId, n)} />
              {line.maxStock <= 3 && <span className="text-[0.75rem] text-clay">{fmt(d.cart.stockLimited, { n: line.maxStock })}</span>}
            </div>
          )}
          <Price price={line.price * line.qty} compareAt={line.compareAtPrice ? line.compareAtPrice * line.qty : null} size="sm" className="justify-end" />
        </div>
      </div>
    </motion.li>
  );
}
