"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CartQuote } from "@/lib/commerce/cart";
import { useCart, useHydrated } from "./client";

/**
 * Re-validates the local bag against the server (current price, stock, availability) and
 * reconciles the stored lines. Returns the server quote used for all displayed totals.
 */
export function useCartQuote(locale: string, active = true) {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [changed, setChanged] = useState(false);
  const seq = useRef(0);
  const key = lines.map((l) => `${l.variantId}:${l.qty}`).join(",");

  const run = useCallback(async () => {
    const id = ++seq.current;
    const current = useCart.getState().lines;
    if (!current.length) {
      setQuote(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cart/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale, lines: current.map((l) => ({ variantId: l.variantId, qty: l.qty })) }),
      });
      if (!res.ok || id !== seq.current) return;
      const q = (await res.json()) as CartQuote;
      const store = useCart.getState();
      let diff = false;
      for (const vid of q.removed) {
        store.remove(vid);
        diff = true;
      }
      for (const l of q.lines) {
        const local = store.lines.find((x) => x.variantId === l.variantId);
        if (!local) continue;
        if (l.issue === "unavailable") {
          diff = true;
          store.patch(l.variantId, { maxStock: 0, price: l.price, compareAtPrice: l.compareAtPrice });
          continue;
        }
        const patch = { price: l.price, compareAtPrice: l.compareAtPrice, maxStock: l.stock, name: l.name, brand: l.brand, image: l.image || local.image, slug: l.slug };
        if (local.price !== l.price || local.qty > l.stock) diff = true;
        store.patch(l.variantId, local.qty > l.stock ? { ...patch, qty: l.stock } : patch);
      }
      setChanged(diff);
      setQuote(q);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    if (!hydrated || !active) return;
    const t = setTimeout(run, 250);
    return () => clearTimeout(t);
  }, [hydrated, active, key, run]);

  return { quote, loading, changed, refresh: run };
}
