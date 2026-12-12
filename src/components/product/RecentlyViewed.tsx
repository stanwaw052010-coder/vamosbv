"use client";
import { useEffect, useState } from "react";
import type { ProductSummary } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useRecent, useHydrated } from "@/lib/store/client";
import { ProductRail } from "./ProductRail";

export function RecentlyViewed({ excludeId }: { excludeId?: number }) {
  const { d, locale } = useI18n();
  const hydrated = useHydrated();
  const ids = useRecent((s) => s.ids).filter((id) => id !== excludeId).slice(0, 8);
  const key = ids.join(",");
  const [items, setItems] = useState<ProductSummary[]>([]);
  useEffect(() => {
    if (!hydrated || !key) return;
    const ctrl = new AbortController();
    fetch(`/api/products?locale=${locale}&ids=${key}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j: { products: ProductSummary[] }) => setItems(j.products))
      .catch(() => {});
    return () => ctrl.abort();
  }, [hydrated, key, locale]);
  if (!items.length) return null;
  return <ProductRail title={d.product.recentlyViewed} products={items} />;
}
