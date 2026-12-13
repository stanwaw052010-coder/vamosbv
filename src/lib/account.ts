import "server-only";
import { and, count, eq, inArray, sum } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";

export async function itemCounts(orderIds: number[]) {
  if (!orderIds.length) return new Map<number, number>();
  const rows = await db
    .select({ id: s.orderItems.orderId, n: sum(s.orderItems.quantity) })
    .from(s.orderItems)
    .where(inArray(s.orderItems.orderId, orderIds))
    .groupBy(s.orderItems.orderId)
    .all();
  return new Map(rows.map((r) => [r.id, Number(r.n ?? 0)]));
}

export const defaultAddress = async (userId: number) =>
  await db.select().from(s.addresses).where(and(eq(s.addresses.userId, userId), eq(s.addresses.isDefault, true))).get() ?? null;

export const wishlistCount = async (userId: number) => (await db.select({ n: count() }).from(s.wishlistItems).where(eq(s.wishlistItems.userId, userId)).get())?.n ?? 0;
