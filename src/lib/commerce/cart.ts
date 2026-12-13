import "server-only";
import { inArray } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import { getAllProducts } from "@/lib/catalog/queries";
import { getSettings } from "@/lib/settings";
import { cheapestRate } from "./shipping";

export type CartInput = { variantId: number; qty: number }[];

export type PricedLine = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  sku: string;
  image: string;
  optionName: string | null;
  optionLabel: string | null;
  price: number;
  compareAtPrice: number | null;
  qty: number;
  requestedQty: number;
  stock: number;
  isDemo: boolean;
  issue: null | "unavailable" | "stock";
};

/**
 * Re-prices a cart against the database. The client cart is only a convenience copy —
 * every total shown at checkout and stored on an order comes from here.
 */
export async function priceCart(locale: Locale, input: CartInput) {
  const wanted = new Map<number, number>();
  for (const l of input) {
    const id = Math.trunc(Number(l.variantId));
    const qty = Math.max(0, Math.min(99, Math.trunc(Number(l.qty))));
    if (id > 0 && qty > 0) wanted.set(id, (wanted.get(id) ?? 0) + qty);
  }
  const ids = [...wanted.keys()];
  const variants = ids.length ? await db.select().from(s.productVariants).where(inArray(s.productVariants.id, ids)).all() : [];
  const products = new Map((await getAllProducts(locale)).map((p) => [p.id, p]));

  const lines: PricedLine[] = [];
  const removed: number[] = [];
  for (const id of ids) {
    const v = variants.find((x) => x.id === id);
    const p = v ? products.get(v.productId) : undefined;
    const vs = p?.variants.find((x) => x.id === id);
    // A product without a price (price on request) cannot be bought online.
    if (!v || !p || !vs || vs.price <= 0) {
      removed.push(id);
      continue;
    }
    const requested = wanted.get(id)!;
    const qty = Math.min(requested, vs.stock);
    lines.push({
      variantId: id,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      sku: vs.sku,
      image: p.images[0] ?? "",
      optionName: p.optionLabel,
      optionLabel: p.variants.length > 1 ? vs.label : null,
      price: vs.price,
      compareAtPrice: vs.compareAtPrice,
      qty,
      requestedQty: requested,
      stock: vs.stock,
      isDemo: p.isDemo,
      issue: vs.stock <= 0 ? "unavailable" : qty < requested ? "stock" : null,
    });
  }

  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const savings = lines.reduce((a, l) => a + (l.compareAtPrice && l.compareAtPrice > l.price ? (l.compareAtPrice - l.price) * l.qty : 0), 0);
  const { shipping } = await getSettings();
  const threshold = shipping.freeShippingThreshold;
  return {
    lines,
    removed,
    subtotal,
    savings,
    count: lines.reduce((a, l) => a + l.qty, 0),
    freeShippingThreshold: threshold,
    freeShippingRemaining: threshold == null ? null : Math.max(0, threshold - subtotal),
    shippingFrom: cheapestRate(shipping, "BE"),
    ratesConfirmed: shipping.confirmed,
  };
}
export type CartQuote = Awaited<ReturnType<typeof priceCart>> & { shipping?: import("./shipping").ShippingOption[] | null };
