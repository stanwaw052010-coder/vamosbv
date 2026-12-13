import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { svgResponse } from "@/lib/renders/serve";

export async function GET(_req: Request, ctx: RouteContext<"/demo/categories/[slug]/[view]">) {
  const { slug, view } = await ctx.params;
  const cat = await db.select({ art: s.categories.art }).from(s.categories).where(eq(s.categories.slug, slug)).get();
  return svgResponse(cat?.art, view);
}
