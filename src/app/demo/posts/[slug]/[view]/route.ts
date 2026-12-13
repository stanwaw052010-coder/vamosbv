import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { svgResponse } from "@/lib/renders/serve";

export async function GET(_req: Request, ctx: RouteContext<"/demo/posts/[slug]/[view]">) {
  const { slug, view } = await ctx.params;
  const post = await db.select({ cover: s.posts.cover }).from(s.posts).where(eq(s.posts.slug, slug)).get();
  return svgResponse(post?.cover, view);
}
