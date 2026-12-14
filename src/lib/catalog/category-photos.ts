/**
 * Pictures for the store's own categories, composed from its product photos (public/home): the tile on
 * the home page and the panel in the category page header. A category image uploaded in the admin
 * takes precedence.
 */
const PHOTOS: Record<string, { tile: string; header: string }> = {
  rackets: { tile: "/home/rackets-head-extreme.webp", header: "/home/header-rackets.webp" },
  "strings-grips": { tile: "/home/strings-reels.webp", header: "/home/header-strings.webp" },
  shoes: { tile: "/home/shoes-rush-pro.webp", header: "/home/header-shoes.webp" },
  accessories: { tile: "/home/accessories.webp", header: "/home/header-accessories.webp" },
};

export const categoryPhoto = (slug: string, kind: "tile" | "header"): string | null => PHOTOS[slug]?.[kind] ?? null;
