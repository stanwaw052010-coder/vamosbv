"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { getOrderById, markOrderPaid, updateOrderStatus } from "@/lib/commerce/orders";
import { ORDER_STATUSES } from "@/lib/db/schema";

const back = (id: number, msg: string, error = false) => redirect(`/admin/orders/${id}?${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);

export async function changeOrderStatus(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const status = z.enum(ORDER_STATUSES as [string, ...string[]]).safeParse(form.get("status"));
  const o = await getOrderById(id);
  if (!o || !status.success) back(id, "Invalid status.", true);
  const next = status.data as (typeof ORDER_STATUSES)[number];
  if (next === "paid" || next === "pending_payment") back(id, "Payment states are set by the payment provider. Use “Mark as paid” only when you have confirmed the payment yourself.", true);
  if (o!.paymentStatus !== "paid" && ["processing", "shipped", "delivered"].includes(next)) back(id, "This order is not paid yet, so it cannot be fulfilled.", true);
  const tracking = String(form.get("tracking") ?? "").trim().slice(0, 64);
  await updateOrderStatus(id, next, {
    tracking: tracking || undefined,
    note: String(form.get("note") ?? "").trim().slice(0, 500) || null,
    actor: `staff:${user.name}`,
    notify: form.get("notify") === "on",
    restock: form.get("restock") === "on" && (next === "cancelled" || next === "refunded"),
  });
  revalidatePath("/admin", "layout");
  back(id, `Status changed to ${next.replace("_", " ")}.`);
}

export async function saveTracking(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const tracking = String(form.get("tracking") ?? "").trim().slice(0, 64);
  await db.update(s.orders).set({ trackingNumber: tracking || null, updatedAt: new Date() }).where(eq(s.orders.id, id)).run();
  back(id, "Tracking number saved.");
}

export async function addOrderNote(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  if (!note) back(id, "Write a note first.", true);
  await db.insert(s.orderEvents).values({ orderId: id, status: "note", note, actor: `staff:${user.name}` }).run();
  back(id, "Note added.");
}

export async function markPaidManually(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const ref = String(form.get("ref") ?? "").trim().slice(0, 120);
  const o = await getOrderById(id);
  if (!o || o.paymentStatus === "paid") back(id, "Order is already paid.", true);
  if (!ref) back(id, "Enter the payment reference you verified (e.g. the Stripe payment ID).", true);
  await markOrderPaid(id, `manual: ${ref}`, `staff:${user.name}`);
  revalidatePath("/admin", "layout");
  back(id, "Order marked as paid. Stock was committed and the confirmation email sent.");
}
