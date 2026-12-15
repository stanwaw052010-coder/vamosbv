import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import type { Order, OrderStatus } from "@/lib/db/schema";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email/send";
import { orderConfirmationEmail, staffOrderEmail, statusEmail } from "@/lib/email/templates";
import { priceCart } from "./cart";
import { shippingOptions } from "./shipping";
import type { CheckoutInput } from "./checkout-schema";

export type CreateOrderResult = { ok: true; order: Order } | { ok: false; error: "empty" | "stock" | "method" | "pickup" };

async function newNumber() {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 10; i++) {
    const n = `VM${stamp}-${randomInt(1000, 9999)}`;
    if (!await db.select({ id: s.orders.id }).from(s.orders).where(eq(s.orders.number, n)).get()) return n;
  }
  return `VM${stamp}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Creates an order in "pending_payment" from a validated checkout. Prices, stock and shipping are recomputed here. */
export async function createOrder(input: CheckoutInput, userId: number | null, providerId: string): Promise<CreateOrderResult> {
  const locale = (isLocale(input.locale) ? input.locale : "en") as Locale;
  const quote = await priceCart(locale, input.lines);
  if (!quote.lines.length) return { ok: false, error: "empty" };
  if (quote.removed.length || quote.lines.some((l) => l.issue)) return { ok: false, error: "stock" };

  const { shipping } = await getSettings();
  const options = shippingOptions(shipping, input.country, quote.subtotal, locale);
  const method = options.find((o) => o.id === input.method);
  if (!method) return { ok: false, error: "method" };
  const pickup = method.type === "pickup" ? input.pickupPoint : null;
  if (method.type === "pickup" && (!pickup || pickup.carrier !== method.carrier)) return { ok: false, error: "pickup" };

  // Picked before the transaction: it reads through its own connection.
  const number = await newNumber();
  const order = await db.transaction(async (tx) => {
    const o = await tx
      .insert(s.orders)
      .values({
        number,
        accessToken: randomBytes(24).toString("base64url"),
        userId,
        email: input.email,
        phone: input.phone,
        customerName: input.fullName,
        shippingAddress: { fullName: input.fullName, line1: input.line1, line2: input.line2 || undefined, postalCode: input.postalCode, city: input.city, country: input.country },
        shippingMethod: method.label,
        shippingCarrier: method.carrier,
        pickupPoint: pickup ?? null,
        subtotal: quote.subtotal,
        discountTotal: 0,
        shippingTotal: method.price,
        total: quote.subtotal + method.price,
        status: "pending_payment",
        paymentStatus: "unpaid",
        paymentProvider: providerId,
        paymentMethod: input.payment,
        notes: input.notes || null,
        locale,
      })
      .returning()
      .get();
    for (const l of quote.lines)
      await tx.insert(s.orderItems)
        .values({ orderId: o.id, productId: l.productId, variantId: l.variantId, name: l.name, brand: l.brand, optionLabel: l.optionLabel ? `${l.optionName}: ${l.optionLabel}` : null, sku: l.sku, image: l.image, unitPrice: l.price, compareAtPrice: l.compareAtPrice, quantity: l.qty })
        .run();
    const note = providerId === "manual" ? "Заказ оформлен без онлайн-оплаты: свяжитесь с покупателем и договоритесь об оплате" : `Заказ оформлен (${providerId})`;
    await tx.insert(s.orderEvents).values({ orderId: o.id, status: "pending_payment", note, actor: "customer" }).run();
    return o;
  });
  // Without online payment the order is complete as it is: tell the customer it was received and the
  // shop that it awaits payment. Stock is taken only when staff mark it paid (markOrderPaid).
  if (providerId === "manual") {
    const items = await getOrderItems(order.id);
    await sendEmail({ to: order.email, ...await orderConfirmationEmail(order, items, true), kind: "order_received", orderId: order.id });
    const staff = process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email;
    if (staff) await sendEmail({ to: staff, ...await staffOrderEmail(order, items, true), kind: "staff_new_order", orderId: order.id, replyTo: order.email });
  }
  return { ok: true, order };
}

export const getOrderItems = (orderId: number) => db.select().from(s.orderItems).where(eq(s.orderItems.orderId, orderId)).all();
export const getOrderEvents = (orderId: number) => db.select().from(s.orderEvents).where(eq(s.orderEvents.orderId, orderId)).orderBy(s.orderEvents.createdAt, s.orderEvents.id).all();
export const getOrderById = async (id: number) => await db.select().from(s.orders).where(eq(s.orders.id, id)).get() ?? null;
export const getOrderByNumber = async (n: string) => await db.select().from(s.orders).where(eq(s.orders.number, n)).get() ?? null;
export const ordersForUser = (userId: number) => db.select().from(s.orders).where(eq(s.orders.userId, userId)).orderBy(desc(s.orders.createdAt)).all();

/**
 * Confirms payment: commits stock and sends notifications. Idempotent — safe to call from both the
 * webhook and the return page.
 */
export async function markOrderPaid(orderId: number, paymentRef: string | null, actor = "payment") {
  const result = await db.transaction(async (tx) => {
    const o = await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).get();
    if (!o || o.paymentStatus === "paid") return null;
    const items = await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, orderId)).all();
    const shortages: string[] = [];
    for (const i of items) {
      if (!i.variantId) continue;
      const v = await tx.select({ stock: s.productVariants.stock }).from(s.productVariants).where(eq(s.productVariants.id, i.variantId)).get();
      if (!v) continue;
      if (v.stock < i.quantity) shortages.push(`${i.sku} (${v.stock}/${i.quantity})`);
      await tx.update(s.productVariants).set({ stock: sql`max(0, ${s.productVariants.stock} - ${i.quantity})` }).where(eq(s.productVariants.id, i.variantId)).run();
    }
    await tx.update(s.orders).set({ status: "paid", paymentStatus: "paid", paymentRef, stockCommitted: true, updatedAt: new Date() }).where(eq(s.orders.id, orderId)).run();
    await tx.insert(s.orderEvents).values({ orderId, status: "paid", note: paymentRef ? `Оплата подтверждена (${paymentRef})` : "Оплата подтверждена", actor }).run();
    if (shortages.length) await tx.insert(s.orderEvents).values({ orderId, status: "paid", note: `⚠ Не хватает на складе: ${shortages.join(", ")}`, actor: "system" }).run();
    return { order: (await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).get())!, items };
  });
  if (!result) return false;
  const { order, items } = result;
  const c = await orderConfirmationEmail(order, items);
  await sendEmail({ to: order.email, ...c, kind: "order_confirmation", orderId: order.id });
  // When staff mark the payment themselves they already know; the shop is told only about payments that arrive online.
  const staff = actor.startsWith("staff:") ? null : process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email;
  if (staff) await sendEmail({ to: staff, ...await staffOrderEmail(order, items), kind: "staff_new_order", orderId: order.id, replyTo: order.email });
  return true;
}

export async function markPaymentFailed(orderId: number, note: string) {
  const o = await getOrderById(orderId);
  if (!o || o.paymentStatus === "paid") return;
  await db.update(s.orders).set({ paymentStatus: "failed", updatedAt: new Date() }).where(eq(s.orders.id, orderId)).run();
  await db.insert(s.orderEvents).values({ orderId, status: o.status, note, actor: "payment" }).run();
}

const NOTIFY: OrderStatus[] = ["processing", "shipped", "delivered", "cancelled", "refunded"];

/** Staff status change; emails the customer for meaningful steps. Restocks on cancel/refund when asked. */
export async function updateOrderStatus(orderId: number, status: OrderStatus, opts: { tracking?: string | null; note?: string | null; actor: string; notify?: boolean; restock?: boolean }) {
  const o = await getOrderById(orderId);
  if (!o) return false;
  await db.transaction(async (tx) => {
    const patch: Partial<Order> = { status, updatedAt: new Date() };
    if (opts.tracking !== undefined) patch.trackingNumber = opts.tracking || null;
    if (status === "refunded") patch.paymentStatus = "refunded";
    const restock = !!opts.restock && o.stockCommitted && (status === "cancelled" || status === "refunded");
    if (restock) {
      for (const i of await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, orderId)).all())
        if (i.variantId) await tx.update(s.productVariants).set({ stock: sql`${s.productVariants.stock} + ${i.quantity}` }).where(eq(s.productVariants.id, i.variantId)).run();
      patch.stockCommitted = false;
    }
    await tx.update(s.orders).set(patch).where(eq(s.orders.id, orderId)).run();
    await tx.insert(s.orderEvents).values({ orderId, status, note: [opts.note, restock ? "Товары возвращены на склад" : null].filter(Boolean).join(" · ") || null, actor: opts.actor }).run();
  });
  const updated = (await getOrderById(orderId))!;
  if (opts.notify !== false && NOTIFY.includes(status) && status !== o.status) {
    await sendEmail({ to: updated.email, ...await statusEmail(updated), kind: `status_${status}`, orderId });
  }
  return true;
}

/** Order lookup for the customer-facing page: by access token or by the signed-in owner. */
export async function orderForViewer(number: string, token: string | null, userId: number | null) {
  const o = await getOrderByNumber(number);
  if (!o) return null;
  const tokenOk = !!token && token.length === o.accessToken.length && token === o.accessToken;
  if (!tokenOk && !(userId && o.userId === userId)) return null;
  return o;
}

export async function hasPaidOrderWith(userId: number, productId: number) {
  return !!await db
    .select({ id: s.orderItems.id })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
    .where(and(eq(s.orders.userId, userId), eq(s.orderItems.productId, productId), eq(s.orders.paymentStatus, "paid")))
    .get();
}
