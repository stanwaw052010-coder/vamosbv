import type { SpecValue } from "@/lib/db/schema";

export type VariantSummary = {
  id: number;
  sku: string;
  value: string | null;
  label: string;
  stock: number;
  price: number;
  compareAtPrice: number | null;
};

/** Serializable product data used by cards, grids, search, wishlist and compare. */
export type ProductSummary = {
  id: number;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  brandSlug: string;
  categoryId: number;
  categorySlug: string;
  topCategorySlug: string;
  categoryName: string;
  tagline: string;
  price: number;
  compareAtPrice: number | null;
  /** True when variants have different prices ("from" price). */
  priceVaries: boolean;
  /** Strings: per-racket price in the stringing service, when the store set one. */
  stringingPrice: number | null;
  images: string[];
  isNew: boolean;
  featured: boolean;
  isDemo: boolean;
  stock: number;
  optionKey: string | null;
  optionLabel: string | null;
  variants: VariantSummary[];
  rating: number | null;
  reviewCount: number;
  colorHex: string | null;
  colorName: string | null;
  styleGroup: string | null;
  specs: Record<string, SpecValue>;
  createdAt: number;
  position: number;
  sales: number;
};

export type CategoryNode = {
  id: number;
  slug: string;
  name: string;
  description: string;
  parentId: number | null;
  filters: string[];
  image: string | null;
  artUrl: string | null;
  position: number;
  children: CategoryNode[];
  productCount: number;
};

export type FacetOption = { value: string; label: string; count: number; swatch?: string };
export type Facet =
  | { key: string; label: string; type: "enum"; options: FacetOption[]; selected: string[] }
  | { key: string; label: string; type: "range"; unit?: string; min: number; max: number; selected: [number, number] | null }
  | { key: string; label: string; type: "toggle"; count: number; selected: boolean };

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "rating" | "name";

/**
 * A product without a price (0) is shown as "price on request": it is visible in the shop,
 * customers can ask about it, but it cannot be added to the cart.
 */
export const isPriceOnRequest = (p: { price: number }) => p.price <= 0;
