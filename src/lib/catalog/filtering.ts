/**
 * Faceted filtering, sorting and pagination over product summaries.
 * Facet counts follow the standard rule: each facet is counted with every *other* active filter applied.
 */
import type { Locale } from "@/lib/i18n/config";
import { tr } from "@/lib/i18n/config";
import { attributes, formatAttrValue, optionLabels, formatOptionValue } from "./attributes";
import { isPriceOnRequest, type Facet, type FacetOption, type ProductSummary, type SortKey } from "./types";

export const PAGE_SIZE = 12;
export const SORTS: SortKey[] = ["featured", "newest", "price-asc", "price-desc", "rating", "name"];
const OPTION_KEYS = ["grip", "size", "pack", "length"];
const RESERVED = new Set(["sort", "p", "q", "price", "brand", "stock", "sale", "category"]);

export type FilterState = {
  enums: Record<string, string[]>;
  ranges: Record<string, [number, number]>;
  price: [number, number] | null;
  brands: string[];
  categories: string[];
  inStock: boolean;
  onSale: boolean;
  sort: SortKey;
  page: number;
  q: string;
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const list = (v: string | string[] | undefined) =>
  one(v)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const range = (v: string | string[] | undefined): [number, number] | null => {
  const m = one(v).match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

export function parseFilters(sp: SP): FilterState {
  const enums: Record<string, string[]> = {};
  const ranges: Record<string, [number, number]> = {};
  for (const [key, raw] of Object.entries(sp)) {
    if (RESERVED.has(key)) continue;
    const def = attributes[key];
    if (def?.type === "range") {
      const r = range(raw);
      if (r) ranges[key] = r;
    } else if (def || OPTION_KEYS.includes(key)) {
      const vals = list(raw);
      if (vals.length) enums[key] = vals;
    }
  }
  const sort = one(sp.sort) as SortKey;
  const price = range(sp.price);
  return {
    enums,
    ranges,
    price: price ? [price[0] * 100, price[1] * 100] : null,
    brands: list(sp.brand),
    categories: list(sp.category),
    inStock: one(sp.stock) === "1",
    onSale: one(sp.sale) === "1",
    sort: SORTS.includes(sort) ? sort : "featured",
    page: Math.max(1, Math.min(50, Number(one(sp.p)) || 1)),
    q: one(sp.q).slice(0, 80),
  };
}

function specValues(p: ProductSummary, key: string): string[] {
  const v = p.specs[key];
  if (v === undefined || v === null || v === "") return [];
  return Array.isArray(v) ? v.map(String) : [String(v)];
}

type Skip = { skip?: string };
function matches(p: ProductSummary, f: FilterState, { skip }: Skip = {}): boolean {
  if (skip !== "brand" && f.brands.length && !f.brands.includes(p.brandSlug)) return false;
  if (skip !== "category" && f.categories.length && !f.categories.includes(p.topCategorySlug)) return false;
  if (skip !== "price" && f.price && (isPriceOnRequest(p) || p.price < f.price[0] || p.price > f.price[1])) return false;
  if (skip !== "stock" && f.inStock && p.stock <= 0) return false;
  if (skip !== "sale" && f.onSale && !p.compareAtPrice) return false;
  for (const [key, vals] of Object.entries(f.enums)) {
    if (key === skip) continue;
    if (OPTION_KEYS.includes(key)) {
      if (p.optionKey !== key) return false;
      if (!p.variants.some((v) => v.value && vals.includes(v.value) && v.stock > 0)) return false;
    } else if (!specValues(p, key).some((v) => vals.includes(v))) return false;
  }
  for (const [key, [lo, hi]] of Object.entries(f.ranges)) {
    if (key === skip) continue;
    const v = Number(p.specs[key]);
    if (!Number.isFinite(v) || v < lo || v > hi) return false;
  }
  return true;
}

export function applyFilters(products: ProductSummary[], f: FilterState) {
  return products.filter((p) => matches(p, f));
}

export function sortProducts(products: ProductSummary[], sort: SortKey) {
  const arr = [...products];
  switch (sort) {
    case "newest":
      return arr.sort((a, b) => b.createdAt - a.createdAt);
    case "price-asc":
      return arr.sort((a, b) => Number(isPriceOnRequest(a)) - Number(isPriceOnRequest(b)) || a.price - b.price);
    case "price-desc":
      return arr.sort((a, b) => Number(isPriceOnRequest(a)) - Number(isPriceOnRequest(b)) || b.price - a.price);
    case "rating":
      return arr.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount);
    case "name":
      return arr.sort((a, b) => `${a.name}`.localeCompare(`${b.name}`));
    default:
      // featured: buyable or "price on request" first, the store's own products before demo ones,
      // then featured, new, merchandising position
      return arr.sort(
        (a, b) =>
          Number(b.stock > 0 || isPriceOnRequest(b)) - Number(a.stock > 0 || isPriceOnRequest(a)) ||
          Number(a.isDemo) - Number(b.isDemo) ||
          Number(b.featured) - Number(a.featured) ||
          Number(b.isNew) - Number(a.isNew) ||
          a.position - b.position,
      );
  }
}

const sortNum = (a: string, b: string) => {
  const na = parseFloat(a);
  const nb = parseFloat(b);
  return Number.isFinite(na) && Number.isFinite(nb) ? na - nb : a.localeCompare(b);
};
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

export function buildFacets(
  base: ProductSummary[],
  f: FilterState,
  keys: string[],
  locale: Locale,
  labels: { brand: string; price: string; inStock: string; onSale: string; categories: string },
  extras: { categories?: { slug: string; name: string }[] } = {},
): Facet[] {
  const facets: Facet[] = [];

  if (extras.categories?.length) {
    const pool = base.filter((p) => matches(p, f, { skip: "category" }));
    const options = extras.categories
      .map((c) => ({ value: c.slug, label: c.name, count: pool.filter((p) => p.topCategorySlug === c.slug).length }))
      .filter((o) => o.count > 0 || f.categories.includes(o.value));
    if (options.length > 1) facets.push({ key: "category", label: labels.categories, type: "enum", options, selected: f.categories });
  }

  for (const key of keys) {
    const pool = base.filter((p) => matches(p, f, { skip: key }));
    if (OPTION_KEYS.includes(key)) {
      const counts = new Map<string, number>();
      for (const p of pool)
        if (p.optionKey === key)
          for (const v of p.variants) if (v.value && v.stock > 0) counts.set(v.value, (counts.get(v.value) ?? 0) + 1);
      const values = [...counts.keys()].sort((a, b) =>
        key === "size" && SIZE_ORDER.includes(a) && SIZE_ORDER.includes(b) ? SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b) : sortNum(a, b),
      );
      if (values.length)
        facets.push({
          key,
          label: tr(optionLabels[key] ?? { en: key }, locale),
          type: "enum",
          options: values.map((v) => ({ value: v, label: formatOptionValue(key, v, locale), count: counts.get(v)! })),
          selected: f.enums[key] ?? [],
        });
      continue;
    }
    const def = attributes[key];
    if (!def) continue;
    if (def.type === "range") {
      const nums = base.map((p) => Number(p.specs[key])).filter((n) => Number.isFinite(n));
      if (nums.length < 2) continue;
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      if (min === max) continue;
      facets.push({ key, label: tr(def.label, locale), type: "range", unit: def.unit, min, max, selected: f.ranges[key] ?? null });
      continue;
    }
    const counts = new Map<string, number>();
    for (const p of pool) for (const v of new Set(specValues(p, key))) counts.set(v, (counts.get(v) ?? 0) + 1);
    for (const v of f.enums[key] ?? []) if (!counts.has(v)) counts.set(v, 0);
    let values = [...counts.keys()];
    values = def.order ? values.sort((a, b) => idx(def.order!, a) - idx(def.order!, b)) : values.sort(sortNum);
    if (values.length < 2 && !(f.enums[key]?.length)) continue;
    const options: FacetOption[] = values.map((v) => ({
      value: v,
      label: formatAttrValue(key, v, locale),
      count: counts.get(v)!,
      swatch: key === "colorFamily" ? colorSwatch[v] : undefined,
    }));
    facets.push({ key, label: tr(def.label, locale), type: "enum", options, selected: f.enums[key] ?? [] });
  }

  // Brand
  {
    const pool = base.filter((p) => matches(p, f, { skip: "brand" }));
    const counts = new Map<string, { label: string; count: number }>();
    for (const p of base) if (!counts.has(p.brandSlug)) counts.set(p.brandSlug, { label: p.brand, count: 0 });
    for (const p of pool) counts.get(p.brandSlug)!.count++;
    const options = [...counts.entries()].map(([value, o]) => ({ value, label: o.label, count: o.count })).sort((a, b) => a.label.localeCompare(b.label));
    if (options.length > 1) facets.unshift({ key: "brand", label: labels.brand, type: "enum", options, selected: f.brands });
  }
  // Price
  {
    const prices = base.filter((p) => !isPriceOnRequest(p)).map((p) => p.price);
    if (prices.length > 1) {
      const min = Math.floor(Math.min(...prices) / 100);
      const max = Math.ceil(Math.max(...prices) / 100);
      if (max > min)
        facets.splice(facets[0]?.key === "brand" ? 1 : 0, 0, {
          key: "price",
          label: labels.price,
          type: "range",
          unit: "€",
          min,
          max,
          selected: f.price ? [f.price[0] / 100, f.price[1] / 100] : null,
        });
    }
  }
  // "In stock only" makes sense only when something here is in stock (price-on-request items carry no stock).
  if (f.inStock || base.some((p) => p.stock > 0))
    facets.push({ key: "stock", label: labels.inStock, type: "toggle", count: base.filter((p) => matches(p, f, { skip: "stock" }) && p.stock > 0).length, selected: f.inStock });
  const saleCount = base.filter((p) => matches(p, f, { skip: "sale" }) && !!p.compareAtPrice).length;
  if (saleCount > 0 || f.onSale) facets.push({ key: "sale", label: labels.onSale, type: "toggle", count: saleCount, selected: f.onSale });
  return facets;
}

const idx = (arr: string[], v: string) => {
  const i = arr.indexOf(v);
  return i === -1 ? 999 : i;
};

export const colorSwatch: Record<string, string> = {
  white: "#f6f3ec",
  green: "#2a4f3b",
  blue: "#2f4f78",
  yellow: "#c2d14b",
  red: "#bf4f2a",
  // A product colour (string coil), not a UI colour.
  pink: "#e0408f",
  sand: "#e2d6bd",
  grey: "#9aa39d",
  orange: "#e07a2f",
  // A product colour (string coil), not a UI colour: a dark charcoal swatch.
  black: "#2e3431",
};

export function countActive(f: FilterState) {
  return (
    Object.values(f.enums).reduce((a, v) => a + v.length, 0) +
    Object.keys(f.ranges).length +
    (f.price ? 1 : 0) +
    f.brands.length +
    f.categories.length +
    (f.inStock ? 1 : 0) +
    (f.onSale ? 1 : 0)
  );
}
