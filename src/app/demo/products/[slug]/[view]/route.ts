import { demoRender } from "@/lib/demo/catalog";
import { svgResponse } from "@/lib/renders/serve";

/** Generated demo product imagery: /demo/products/{slug}/{1-4}.svg */
export async function GET(_req: Request, ctx: RouteContext<"/demo/products/[slug]/[view]">) {
  const { slug, view } = await ctx.params;
  return svgResponse(demoRender(slug), view);
}
