import Link from "next/link";
import type { Order, OrderItem } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatDateTime } from "@/lib/i18n/format";
import { includedVat } from "@/lib/commerce/shipping";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";

type Event = { id: number; status: string; note: string | null; actor: string | null; createdAt: Date };
const FLOW = ["pending_payment", "paid", "processing", "shipped", "delivered"] as const;

export function StatusPill({ status, locale }: { status: Order["status"]; locale: Locale }) {
  const { d } = getI18n(locale);
  const tone = status === "delivered" || status === "shipped" ? "bg-court-100 text-court-800" : status === "paid" || status === "processing" ? "bg-optic-soft text-court-900" : status === "cancelled" || status === "refunded" ? "bg-clay-soft text-clay-deep" : "bg-sand text-ink-soft";
  return <span className={cn("t-label inline-flex rounded-full px-2.5 py-1", tone)}>{d.order.statuses[status]}</span>;
}

export function OrderDetail({ order, items, events, locale }: { order: Order; items: OrderItem[]; events: Event[]; locale: Locale }) {
  const { d, money, href } = getI18n(locale);
  const a = order.shippingAddress;
  const flowIndex = FLOW.indexOf(order.status as (typeof FLOW)[number]);
  // Customer-facing history: hide internal/system notes.
  const visible = events.filter((e) => e.actor !== "system" && e.status in d.order.statuses);
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-7">
        {flowIndex >= 0 && (
          <ol className="grid grid-cols-5 gap-2" aria-label={d.order.status}>
            {FLOW.map((s, i) => (
              <li key={s} className="text-center">
                <span className={cn("block h-1 rounded-full", i <= flowIndex ? "bg-court-700" : "bg-line-strong")} />
                <span className={cn("mt-2 block text-[0.6875rem] leading-tight sm:text-xs", i <= flowIndex ? "text-ink" : "text-ink-mute")}>{d.order.statuses[s]}</span>
              </li>
            ))}
          </ol>
        )}
        <section>
          <h2 className="t-eyebrow mb-3 text-ink-soft">{d.order.items}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[4px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="t-label block text-ink-mute">{i.brand}</span>
                  <span className="mt-0.5 block font-medium">{i.name}</span>
                  {i.optionLabel && <span className="block text-ink-mute">{i.optionLabel}</span>}
                  <span className="block text-ink-mute tabular">{i.quantity} × {money(i.unitPrice)}</span>
                </span>
                <span className="text-sm font-medium tabular">{money(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.subtotal}</dt><dd className="tabular">{money(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">{d.cart.shipping}</dt><dd className="tabular">{order.shippingTotal ? money(order.shippingTotal) : d.cart.free}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-medium"><dt>{d.cart.total}</dt><dd className="tabular">{money(order.total)}</dd></div>
            <p className="text-right text-xs text-ink-mute">{d.cart.vatNote.replace("{amount}", money(includedVat(order.total, site.vatRate)))}</p>
          </dl>
        </section>
      </div>
      <aside className="space-y-6 lg:col-span-4 lg:col-start-9">
        <dl className="divide-y divide-line rounded-[10px] border border-line bg-paper text-sm">
          <div className="flex justify-between gap-4 px-5 py-3.5"><dt className="text-ink-mute">{d.order.number}</dt><dd className="font-mono">{order.number}</dd></div>
          <div className="flex justify-between gap-4 px-5 py-3.5"><dt className="text-ink-mute">{d.order.date}</dt><dd>{formatDate(order.createdAt, locale)}</dd></div>
          <div className="flex justify-between gap-4 px-5 py-3.5"><dt className="text-ink-mute">{d.order.status}</dt><dd><StatusPill status={order.status} locale={locale} /></dd></div>
          <div className="flex justify-between gap-4 px-5 py-3.5"><dt className="text-ink-mute">{d.order.payment}</dt><dd>{d.order.paymentStatuses[order.paymentStatus]}{order.paymentProvider === "demo" ? ` · ${d.common.demo}` : ""}</dd></div>
          <div className="px-5 py-3.5">
            <dt className="text-ink-mute">{order.pickupPoint ? d.order.pickupPoint : d.order.delivery}</dt>
            <dd className="mt-1.5 leading-relaxed">
              <span className="block font-medium">{order.shippingMethod}</span>
              {order.pickupPoint ? (
                <>
                  <span className="block">{order.pickupPoint.name}</span>
                  <span className="block text-ink-soft">{order.pickupPoint.address}</span>
                </>
              ) : (
                <span className="block text-ink-soft">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.postalCode} {a.city}, {a.country}</span>
              )}
            </dd>
          </div>
          {order.trackingNumber && (
            <div className="flex justify-between gap-4 px-5 py-3.5"><dt className="text-ink-mute">{d.order.tracking}</dt><dd className="font-mono">{order.trackingNumber}</dd></div>
          )}
        </dl>
        {visible.length > 0 && (
          <section>
            <h2 className="t-eyebrow mb-3 text-ink-soft">{d.order.timeline}</h2>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {visible.map((e) => {
                // Payment-provider events that are not a confirmation are failures/expiries.
                const failed = e.actor === "payment" && e.status !== "paid";
                return (
                <li key={e.id} className="relative text-sm">
                  <span className={cn("absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-chalk", failed ? "bg-clay" : "bg-court-600")} />
                  <span className={cn("block font-medium", failed && "text-clay")}>{failed ? d.order.failed : d.order.statuses[e.status as Order["status"]] ?? e.status}</span>
                  <time className="block text-xs text-ink-mute" dateTime={e.createdAt.toISOString()}>{formatDateTime(e.createdAt, locale)}</time>
                </li>
                );
              })}
            </ol>
          </section>
        )}
        <Link href={href("/contact")} className="inline-block text-sm underline underline-offset-4">{d.contact.title}</Link>
      </aside>
    </div>
  );
}
