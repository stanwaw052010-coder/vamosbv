"use server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export type ReviewState = { ok?: boolean; errors?: Partial<Record<"rating" | "body" | "auth" | "duplicate", true>> };

const Schema = z.object({
  productId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(20).max(3000),
  name: z.string().trim().min(1).max(60),
  locale: z.string(),
});

/** Customer review → stored as "pending" until approved in Admin → Reviews. */
export async function submitReview(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const user = await getCurrentUser();
  if (!user) return { errors: { auth: true } };
  const parsed = Schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const keys = new Set(parsed.error.issues.map((i) => i.path[0]));
    return { errors: { rating: keys.has("rating") || undefined, body: keys.has("body") || undefined } };
  }
  const v = parsed.data;
  const product = await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.id, v.productId)).get();
  if (!product) return { errors: { body: true } };
  const existing = await db.select({ id: s.reviews.id }).from(s.reviews).where(and(eq(s.reviews.productId, v.productId), eq(s.reviews.userId, user.id))).get();
  if (existing) return { errors: { duplicate: true } };
  // Verified purchase = the customer has a paid order containing this product.
  const bought = await db
    .select({ id: s.orderItems.id })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
    .where(and(eq(s.orders.userId, user.id), eq(s.orderItems.productId, v.productId), eq(s.orders.paymentStatus, "paid")))
    .get();
  await db.insert(s.reviews)
    .values({
      productId: v.productId,
      userId: user.id,
      authorName: v.name,
      rating: v.rating,
      title: v.title || null,
      body: v.body,
      status: "pending",
      verifiedPurchase: !!bought,
      locale: isLocale(v.locale) ? v.locale : "en",
    })
    .run();
  return { ok: true };
}
