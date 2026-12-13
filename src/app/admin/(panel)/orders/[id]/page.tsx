import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/session";
import { getOrderById, getOrderEvents, getOrderItems } from "@/lib/commerce/orders";
import { includedVat } from "@/lib/commerce/shipping";
import { orderUrl } from "@/lib/email/templates";
import { site } from "@/config/site";
import { AdminPage, Card, Flash, Label, Pill, ORDER_LABEL, ORDER_TONE, euro, dt } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { addOrderNote, changeOrderStatus, markPaidManually, saveTracking } from "@/app/admin/actions/orders";

export const metadata: Metadata = { title: "Order" };

const NEXT: Record<string, string[]> = {
  pending_payment: ["cancelled"],
  paid: ["processing", "shipped", "cancelled", "refunded"],
  processing: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export default async function OrderAdmin({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  await requireStaff();
  const o = await getOrderById(Number((await params).id));
  if (!o) notFound();
  const sp = await searchParams;
  const items = await getOrderItems(o.id);
  const events = await getOrderEvents(o.id);
  const a = o.shippingAddress;
  const options = NEXT[o.status] ?? [];
  return (
    <AdminPage
      back={{ href: "/admin/orders", label: "Orders" }}
      title={o.number}
      description={<>Placed {dt(o.createdAt)} · {o.locale.toUpperCase()} · {o.userId ? "registered customer" : "guest checkout"}</>}
      actions={
        <>
          <Pill tone={ORDER_TONE[o.status]} className="!text-sm">{ORDER_LABEL[o.status]}</Pill>
          <a href={orderUrl(o).replace(site.url, "")} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">Customer view ↗</a>
        </>
      }
    >
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title={`Items · ${items.reduce((n, i) => n + i.quantity, 0)}`} pad={false}>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="h-14 w-11 shrink-0 overflow-hidden rounded-[4px] bg-sand">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    {i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:underline">{i.name}</Link> : <span className="font-medium">{i.name}</span>}
                    <span className="block text-ink-mute">{[i.optionLabel, i.sku].filter(Boolean).join(" · ")}<span className="sm:hidden"> · {i.quantity} × {euro(i.unitPrice)}</span></span>
                  </span>
                  <span className="hidden text-sm text-ink-soft tabular sm:block">{i.quantity} × {euro(i.unitPrice)}</span>
                  <span className="w-20 text-right sm:w-24 text-sm font-medium tabular">{euro(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="ml-auto max-w-xs space-y-1 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-mute">Subtotal</dt><dd className="tabular">{euro(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-mute">Shipping</dt><dd className="tabular">{euro(o.shippingTotal)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-medium"><dt>Total</dt><dd className="tabular">{euro(o.total)}</dd></div>
              <div className="flex justify-between text-xs text-ink-mute"><dt>incl. VAT ({Math.round(site.vatRate * 100)}%)</dt><dd className="tabular">{euro(includedVat(o.total, site.vatRate))}</dd></div>
            </dl>
          </Card>

          <Card title="Update status" description="Customers receive an email for processing, shipped, delivered, cancelled and refunded — untick to skip.">
            {options.length ? (
              <form action={changeOrderStatus} className="grid gap-4 sm:grid-cols-2">
                <input type="hidden" name="id" value={o.id} />
                <div>
                  <Label htmlFor="st">New status</Label>
                  <select id="st" name="status" className="field" defaultValue={options[0]}>
                    {options.map((v) => <option key={v} value={v}>{ORDER_LABEL[v]}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="tr" hint="for shipped">Tracking number</Label>
                  <input id="tr" name="tracking" defaultValue={o.trackingNumber ?? ""} className="field font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="nt" hint="internal, not shown to the customer">Note</Label>
                  <input id="nt" name="note" className="field" />
                </div>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-court-900" /> Email the customer</label>
                {o.stockCommitted && options.some((x) => x === "cancelled" || x === "refunded") && <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="restock" defaultChecked className="h-4 w-4 accent-court-900" /> When cancelling or refunding: return items to stock</label>}
                <div className="sm:col-span-2"><Submit confirm="Change the order status?">Update order</Submit></div>
              </form>
            ) : (
              <p className="text-sm text-ink-mute">This order is closed.</p>
            )}
            {o.status === "refunded" || o.paymentStatus !== "paid" ? null : (
              <p className="mt-4 border-t border-line pt-4 text-xs text-ink-mute">Refunds: issue the refund in your payment provider’s dashboard first, then set the status to Refunded here.</p>
            )}
          </Card>

          {o.paymentStatus !== "paid" && o.status === "pending_payment" && (
            <Card title="Mark as paid" description="Only if you have verified the payment yourself (e.g. the webhook failed). This commits stock and sends the confirmation email.">
              <form action={markPaidManually} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={o.id} />
                <div className="min-w-[16rem] flex-1">
                  <Label htmlFor="ref">Verified payment reference</Label>
                  <input id="ref" name="ref" className="field font-mono" placeholder="pi_… or bank reference" />
                </div>
                <Submit variant="outline" confirm="Mark this order as paid?">Mark as paid</Submit>
              </form>
            </Card>
          )}

          <Card title="History" pad={false}>
            <ol className="divide-y divide-line">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <span className="w-36 shrink-0 text-xs text-ink-mute tabular">{dt(e.createdAt)}</span>
                  <span className="min-w-0 flex-1">
                    {e.status === "note" ? <Pill tone="dark">Note</Pill> : <Pill tone={ORDER_TONE[e.status] ?? "neutral"}>{ORDER_LABEL[e.status] ?? e.status}</Pill>}
                    {e.note && <span className={`ml-2 ${e.note.startsWith("⚠") ? "font-medium text-clay" : "text-ink-soft"}`}>{e.note}</span>}
                  </span>
                  <span className="text-xs text-ink-mute">{e.actor?.replace(/^staff:/, "")}</span>
                </li>
              ))}
            </ol>
            <form action={addOrderNote} className="flex gap-2 border-t border-line p-4">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" placeholder="Add an internal note…" className="field !py-2 text-sm" aria-label="Internal note" />
              <Submit variant="outline" size="sm">Add</Submit>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium">{o.customerName}</p>
            <p className="mt-1 text-sm"><a href={`mailto:${o.email}`} className="underline-offset-4 hover:underline">{o.email}</a></p>
            <p className="text-sm"><a href={`tel:${o.phone}`} className="underline-offset-4 hover:underline">{o.phone}</a></p>
            {o.notes && <p className="mt-4 rounded-[8px] bg-optic-soft px-3 py-2.5 text-sm"><span className="block text-xs font-medium text-court-800">Customer note</span>{o.notes}</p>}
          </Card>
          <Card title="Delivery">
            <p className="text-sm font-medium">{o.shippingMethod}</p>
            {o.pickupPoint ? (
              <p className="mt-2 text-sm text-ink-soft">Pick-up point: <span className="text-ink">{o.pickupPoint.name}</span><br />{o.pickupPoint.address}<br /><span className="font-mono text-xs">{o.pickupPoint.id}</span></p>
            ) : null}
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{a.fullName}<br />{a.line1}{a.line2 ? <><br />{a.line2}</> : null}<br />{a.postalCode} {a.city}<br />{a.country}</p>
            <form action={saveTracking} className="mt-4 flex gap-2 border-t border-line pt-4">
              <input type="hidden" name="id" value={o.id} />
              <input name="tracking" defaultValue={o.trackingNumber ?? ""} placeholder="Tracking number" className="field !py-2 font-mono text-sm" aria-label="Tracking number" />
              <Submit variant="outline" size="sm">Save</Submit>
            </form>
          </Card>
          <Card title="Payment">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-ink-mute">Status</dt><dd><Pill tone={o.paymentStatus === "paid" ? "green" : o.paymentStatus === "failed" ? "clay" : "neutral"}>{o.paymentStatus}</Pill></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-mute">Provider</dt><dd>{o.paymentProvider}{o.paymentProvider === "demo" && " (test)"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-mute">Method</dt><dd>{o.paymentMethod}</dd></div>
              {o.paymentRef && <div className="flex justify-between gap-3"><dt className="text-ink-mute">Reference</dt><dd className="max-w-[12rem] truncate font-mono text-xs" title={o.paymentRef}>{o.paymentRef}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-ink-mute">Stock committed</dt><dd>{o.stockCommitted ? "Yes" : "No"}</dd></div>
            </dl>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
