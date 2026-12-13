import "server-only";
import { and, count, eq, inArray, lte } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";

export const LOW_STOCK = 3;

export async function sidebarCounts() {
  const n = (q: { n: number } | undefined) => q?.n ?? 0;
  return {
    toFulfil: n(await db.select({ n: count() }).from(s.orders).where(inArray(s.orders.status, ["paid", "processing"])).get()),
    stringing: n(await db.select({ n: count() }).from(s.stringingJobs).where(inArray(s.stringingJobs.status, ["requested", "received", "in_progress"])).get()),
    reviews: n(await db.select({ n: count() }).from(s.reviews).where(eq(s.reviews.status, "pending")).get()),
    messages: n(await db.select({ n: count() }).from(s.contactMessages).where(eq(s.contactMessages.handled, false)).get()),
    lowStock: n(
      await db
        .select({ n: count() })
        .from(s.productVariants)
        .innerJoin(s.products, eq(s.products.id, s.productVariants.productId))
        .where(and(eq(s.products.status, "active"), lte(s.productVariants.stock, LOW_STOCK)))
        .get(),
    ),
  };
}
