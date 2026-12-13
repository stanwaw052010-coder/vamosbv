"use client";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

export function Price({ price, compareAt, from, className, size = "md", showSaving = false }: { price: number; compareAt?: number | null; from?: boolean; className?: string; size?: "sm" | "md" | "lg"; showSaving?: boolean }) {
  const { money, d, fmt } = useI18n();
  const onSale = !!compareAt && compareAt > price;
  const pct = onSale ? Math.round((1 - price / compareAt!) * 100) : 0;
  // No price set in the admin: never show "€0.00".
  if (price <= 0)
    return (
      <span className={cn("inline-flex items-baseline font-medium tracking-[-0.01em] text-court-700", size === "lg" && "text-2xl", size === "md" && "text-[0.9375rem]", size === "sm" && "text-sm", className)}>
        {d.product.priceOnRequest}
      </span>
    );
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular", className)}>
      {from && <span className="text-[0.75em] text-ink-mute">{d.product.from}</span>}
      <span className={cn("font-medium tracking-[-0.01em]", size === "lg" && "text-2xl", size === "md" && "text-[0.9375rem]", size === "sm" && "text-sm", onSale && "text-clay")}>
        {money(price)}
      </span>
      {onSale && (
        <>
          <s className={cn("text-ink-mute decoration-1", size === "lg" ? "text-base" : "text-[0.8125rem]")}>
            <span className="sr-only">{d.common.was} </span>
            {money(compareAt!)}
          </s>
          {showSaving && <span className="rounded-full bg-clay-soft px-2 py-0.5 text-xs font-medium text-clay-deep">{fmt(d.product.save, { pct })}</span>}
        </>
      )}
    </span>
  );
}
