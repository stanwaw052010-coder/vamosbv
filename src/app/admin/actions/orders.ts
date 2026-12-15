"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { getOrderById, markOrderPaid, updateOrderStatus } from "@/lib/commerce/orders";
import { ORDER_STATUSES } from "@/lib/db/schema";
import { ORDER_LABEL } from "@/components/admin/ui";

const back = (id: number, msg: string, error = false) => redirect(`/admin/orders/${id}?${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);

export async function changeOrderStatus(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const status = z.enum(ORDER_STATUSES as [string, ...string[]]).safeParse(form.get("status"));
  const o = await getOrderById(id);
  if (!o || !status.success) back(id, "Неверный статус.", true);
  const next = status.data as (typeof ORDER_STATUSES)[number];
  if (next === "paid" || next === "pending_payment") back(id, "Статусы оплаты ставит платёжная система. «Отметить оплату» используйте, только если сами проверили платёж.", true);
  if (o!.paymentStatus !== "paid" && ["processing", "shipped", "delivered"].includes(next)) back(id, "Заказ ещё не оплачен, поэтому его нельзя собирать и отправлять.", true);
  const tracking = String(form.get("tracking") ?? "").trim().slice(0, 64);
  await updateOrderStatus(id, next, {
    tracking: tracking || undefined,
    note: String(form.get("note") ?? "").trim().slice(0, 500) || null,
    actor: `staff:${user.name}`,
    notify: form.get("notify") === "on",
    restock: form.get("restock") === "on" && (next === "cancelled" || next === "refunded"),
  });
  revalidatePath("/admin", "layout");
  back(id, `Статус изменён: «${ORDER_LABEL[next] ?? next}».`);
}

export async function saveTracking(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const tracking = String(form.get("tracking") ?? "").trim().slice(0, 64);
  await db.update(s.orders).set({ trackingNumber: tracking || null, updatedAt: new Date() }).where(eq(s.orders.id, id)).run();
  back(id, "Трек-номер сохранён.");
}

export async function addOrderNote(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  if (!note) back(id, "Сначала напишите заметку.", true);
  await db.insert(s.orderEvents).values({ orderId: id, status: "note", note, actor: `staff:${user.name}` }).run();
  back(id, "Заметка добавлена.");
}

export async function markPaidManually(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const ref = String(form.get("ref") ?? "").trim().slice(0, 120);
  const o = await getOrderById(id);
  if (!o || o.paymentStatus === "paid") back(id, "Заказ уже оплачен.", true);
  if (!ref) back(id, o?.paymentProvider === "manual" ? "Напишите, как покупатель заплатил (например, «перевод от 16.12» или «наличные»)." : "Введите номер платежа, который вы проверили (например, ID платежа в Stripe).", true);
  await markOrderPaid(id, `manual: ${ref}`, `staff:${user.name}`);
  revalidatePath("/admin", "layout");
  back(id, "Заказ отмечен как оплаченный. Товар списан со склада, письмо-подтверждение отправлено.");
}
