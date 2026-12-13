import { NextResponse, type NextRequest } from "next/server";
import { searchCategories, searchProducts } from "@/lib/catalog/queries";
import { localeOr } from "@/lib/api";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const locale = localeOr(req.nextUrl.searchParams.get("locale"));
  if (q.trim().length < 2) return NextResponse.json({ products: [], categories: [], total: 0 });
  const found = await searchProducts(locale, q);
  return NextResponse.json({
    total: found.length,
    categories: await searchCategories(locale, q),
    products: found.slice(0, 6).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      category: p.categoryName,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      priceVaries: p.priceVaries,
      image: p.images[0] ?? null,
      inStock: p.stock > 0,
    })),
  });
}
