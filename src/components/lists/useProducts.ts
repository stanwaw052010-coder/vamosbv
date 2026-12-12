"use client";
import { useEffect, useState } from "react";
import type { ProductSummary } from "@/lib/catalog/types";

/** Fetch product summaries for a list of ids (keeps the caller's order). */
export function useProducts(ids: number[], locale: string, enabled = true) {
  const key = ids.join(",");
  const [state, setState] = useState<{ key: string; products: ProductSummary[] } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    if (!key) {
      setState({ key, products: [] });
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/products?locale=${locale}&ids=${key}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j: { products: ProductSummary[] }) => setState({ key, products: j.products }))
      .catch(() => {});
    return () => ctrl.abort();
  }, [key, locale, enabled]);
  const loading = enabled && state?.key !== key;
  const byId = new Map((state?.products ?? []).map((p) => [p.id, p]));
  return { loading, products: ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => !!p) };
}
