import { NextResponse, type NextRequest } from "next/server";
import { productsByIds } from "@/lib/catalog/queries";
import { localeOr } from "@/lib/api";

/** Product summaries by id — used by the wishlist, compare and recently-viewed lists. */
export async function GET(req: NextRequest) {
  const locale = localeOr(req.nextUrl.searchParams.get("locale"));
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 200);
  return NextResponse.json({ products: await productsByIds(locale, ids) });
}
