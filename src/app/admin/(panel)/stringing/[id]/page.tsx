import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Store, Truck, Zap } from "lucide-react";
import { requireStaff } from "@/lib/auth/session";
import { getJobById, getJobEvents } from "@/lib/stringing/server";
import { stringingJobUrl } from "@/lib/email/templates";
import { hasStringOnRequest, kgToLbs, racketName } from "@/lib/stringing/shared";
import { formatAttrValue } from "@/lib/catalog/attributes";
import { site } from "@/config/site";
import { JOB_LABEL, JOB_NEXT, JOB_TONE } from "@/lib/admin/stringing";
import { AdminPage, Card, Flash, Label, Pill, euro, dt } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { addJobNote, changeJobStatus, markJobPaid } from "@/app/admin/actions/stringing";

export const metadata: Metadata = { title: "Stringing booking" };

const LINE: Record<string, string> = { labour: "Labour", string: "String", overgrip: "Overgrip", stencil: "Stencil", express: "Express" };
const tension = (kg: number) => `${kg} kg · ${kgToLbs(kg)} lbs`;

export default async function StringingJobAdmin({ params, searchParams }: PageProps<"/admin/stringing/[id]">) {
  await requireStaff();
  const j = await getJobById(Number((await params).id));
  if (!j) notFound();
  const pendingString = j.paymentStatus !== "paid" && hasStringOnRequest(j.items);
  const sp = await searchParams;
  const events = await getJobEvents(j.id);
  const options = JOB_NEXT[j.status];
  const closed = !options.length;

  return (
    <AdminPage
      back={{ href: "/admin/stringing", label: "Stringing" }}
      title={j.number}
      description={<>Booked {dt(j.createdAt)} · {j.locale.toUpperCase()} · {j.userId ? "registered customer" : "guest"}</>}
      actions={
        <>
          {j.express && <Pill tone="optic" className="!text-sm"><Zap className="mr-1 h-3.5 w-3.5" />Express</Pill>}
          <Pill tone={JOB_TONE[j.status]} className="!text-sm">{JOB_LABEL[j.status]}</Pill>
          <Link href={`/admin/stringing/${j.id}/ticket`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">
            <Printer className="h-3.5 w-3.5" /> Print ticket
          </Link>
          <a href={stringingJobUrl(j).replace(site.url, "")} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">Customer view ↗</a>
        </>
      }
    >
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Next step — the most used control, so it comes first. */}
          <Card title="Next step" description="The customer is emailed when you mark the booking received, ready, completed or cancelled (untick to skip).">
            {closed ? (
              <p className="text-sm text-ink-mute">This booking is {JOB_LABEL[j.status].toLowerCase()}.</p>
            ) : (
              <form action={changeJobStatus} className="space-y-4">
                <input type="hidden" name="id" value={j.id} />
                <div className="flex flex-wrap gap-2">
                  {options.map((st, i) => (
                    <Submit key={st} name="status" value={st} variant={st === "cancelled" ? "ghost" : i === 0 ? "primary" : "outline"} confirm={st === "cancelled" ? "Cancel this booking?" : undefined}>
                      {st === "cancelled" ? "Cancel booking" : `Mark ${JOB_LABEL[st].toLowerCase()}`}
                    </Submit>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {j.returnMethod === "post" && (
                    <div>
                      <Label htmlFor="tr" hint="when sending it back">Tracking number</Label>
                      <input id="tr" name="tracking" defaultValue={j.trackingNumber ?? ""} className="field font-mono" />
                    </div>
                  )}
                  <div className={j.returnMethod === "post" ? "" : "sm:col-span-2"}>
                    <Label htmlFor="nt" hint="internal">Note</Label>
                    <input id="nt" name="note" className="field" />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-court-900" /> Email the customer</label>
              </form>
            )}
          </Card>

          <Card title={`Rackets · ${j.rackets}`} pad={false}>
            <ul className="divide-y divide-line">
              {j.items.map((i, k) => (
                <li key={k} className="grid gap-4 px-5 py-5 sm:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    <p className="text-base font-medium">
                      {i.quantity > 1 && <span className="mr-1.5 rounded bg-court-900 px-1.5 py-0.5 text-xs text-optic">{i.quantity}×</span>}
                      {racketName(i.racketBrand, i.racketModel)}
                    </p>
                    <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-ink-mute">{i.mode === "hybrid" ? "Mains" : "String"}</dt>
                        <dd className="font-medium">
                          {i.mode === "own" ? <>Customer’s own: {i.ownString}</> : i.mains?.productId ? <Link href={`/admin/products/${i.mains.productId}`} className="hover:underline">{i.mains.name}</Link> : i.mains?.name}
                          {i.mode !== "own" && i.mains?.material && <span className="block text-xs font-normal text-ink-mute">{formatAttrValue("material", i.mains.material, "en")}{i.mains.gauge && ` · ${i.mains.gauge} mm`}</span>}
                        </dd>
                      </div>
                      {i.mode === "hybrid" && (
                        <div>
                          <dt className="text-xs text-ink-mute">Crosses</dt>
                          <dd className="font-medium">
                            {i.crosses?.productId ? <Link href={`/admin/products/${i.crosses.productId}`} className="hover:underline">{i.crosses.name}</Link> : i.crosses?.name}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-xs text-ink-mute">Tension {i.tensionMains === i.tensionCrosses ? "" : "mains"}</dt>
                        <dd className="font-medium tabular">{tension(i.tensionMains)}</dd>
                      </div>
                      {i.tensionMains !== i.tensionCrosses && (
                        <div>
                          <dt className="text-xs text-ink-mute">Tension crosses</dt>
                          <dd className="font-medium tabular">{tension(i.tensionCrosses)}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-xs text-ink-mute">Customer entered in</dt>
                        <dd>{i.unit}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-mute">Extras</dt>
                        <dd>{[i.preStretch && "Pre-stretch", i.overgrip && "Overgrip", i.stencil && "Stencil"].filter(Boolean).join(" · ") || "—"}</dd>
                      </div>
                    </dl>
                    {i.notes && <p className="mt-3 rounded-[8px] bg-optic-soft px-3 py-2 text-sm"><span className="block text-xs font-medium text-court-800">Note for the stringer</span>{i.notes}</p>}
                  </div>
                  <div className="text-right text-sm sm:min-w-[9rem]">
                    <p className="font-medium tabular">{euro(i.unitPrice * i.quantity)}</p>
                    <ul className="mt-1 space-y-0.5 text-xs text-ink-mute">
                      {i.lines.map((l, n) => (
                        <li key={n} className={l.onRequest ? "font-medium text-clay" : "tabular"}>
                          {LINE[l.kind]} {l.onRequest ? "price to confirm" : euro(l.amount)}
                          {!l.onRequest && i.quantity > 1 && " ×" + i.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="ml-auto max-w-xs space-y-1 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-mute">Rackets</dt><dd className="tabular">{euro(j.subtotal)}</dd></div>
              {j.returnShipping > 0 && <div className="flex justify-between"><dt className="text-ink-mute">Return by post</dt><dd className="tabular">{euro(j.returnShipping)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 font-medium"><dt>Total</dt><dd className="tabular">{euro(j.total)}{pendingString && " + string"}</dd></div>
              {pendingString && <p className="pt-1 text-xs text-clay">A string was booked on “price on request”: it is not in this total. Agree its price with the customer and enter the final amount under Payment.</p>}
            </dl>
          </Card>

          <Card title="History" pad={false}>
            <ol className="divide-y divide-line">
              {events.map((e) => {
                const isNote = e.actor?.startsWith("note:");
                return (
                  <li key={e.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3 text-sm">
                    <span className="w-36 shrink-0 text-xs text-ink-mute tabular">{dt(e.createdAt)}</span>
                    <span className="min-w-0 flex-1">
                      {isNote ? <Pill tone="dark">Note</Pill> : <Pill tone={JOB_TONE[e.status]}>{JOB_LABEL[e.status]}</Pill>}
                      {e.note && <span className="ml-2 text-ink-soft">{e.note}</span>}
                    </span>
                    <span className="text-xs text-ink-mute">{e.actor?.replace(/^(staff|note):/, "")}</span>
                  </li>
                );
              })}
            </ol>
            <form action={addJobNote} className="flex gap-2 border-t border-line p-4">
              <input type="hidden" name="id" value={j.id} />
              <input name="note" placeholder="Add an internal note…" className="field !py-2 text-sm" aria-label="Internal note" />
              <Submit variant="outline" size="sm">Add</Submit>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium">{j.customerName}</p>
            <p className="mt-1 text-sm"><a href={`mailto:${j.email}`} className="underline-offset-4 hover:underline">{j.email}</a></p>
            <p className="text-sm"><a href={`tel:${j.phone}`} className="underline-offset-4 hover:underline">{j.phone}</a></p>
            {j.notes && <p className="mt-4 rounded-[8px] bg-optic-soft px-3 py-2.5 text-sm"><span className="block text-xs font-medium text-court-800">Customer note</span>{j.notes}</p>}
          </Card>

          <Card title="Hand-over">
            <p className="flex items-center gap-2 text-sm font-medium">{j.dropOff === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}Drop-off: {j.dropOff === "store" ? "at the shop" : "by post"}</p>
            {j.preferredDate && <p className="mt-1 text-sm text-ink-soft">Expected {j.preferredDate}</p>}
            <p className="mt-4 flex items-center gap-2 text-sm font-medium">{j.returnMethod === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}Return: {j.returnMethod === "store" ? "collect at the shop" : "by post"}</p>
            {j.returnAddress && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {j.returnAddress.fullName}<br />{j.returnAddress.line1}{j.returnAddress.line2 ? <><br />{j.returnAddress.line2}</> : null}<br />{j.returnAddress.postalCode} {j.returnAddress.city}<br />{j.returnAddress.country}
              </p>
            )}
            {j.trackingNumber && <p className="mt-2 font-mono text-sm">{j.trackingNumber}</p>}
          </Card>

          <Card
            title="Payment"
            description={
              j.paymentStatus === "paid"
                ? undefined
                : pendingString
                  ? "Add the agreed string price to the amount below before recording the payment."
                  : "Paid at the counter or on collection. Change the amount if the final price differs from the estimate."
            }
          >
            {j.paymentStatus === "paid" ? (
              <p className="text-sm">
                <Pill tone="green">Paid</Pill> <span className="ml-1.5 tabular">{euro(j.total)}</span>
                <span className="mt-1 block text-ink-mute">{j.paymentMethod} · {j.paidAt ? dt(j.paidAt) : ""}</span>
              </p>
            ) : (
              <form action={markJobPaid} className="space-y-3">
                <input type="hidden" name="id" value={j.id} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="amt">Amount (€)</Label>
                    <input id="amt" name="amount" defaultValue={(j.total / 100).toFixed(2)} className="field tabular" inputMode="decimal" />
                  </div>
                  <div>
                    <Label htmlFor="mth">Method</Label>
                    <select id="mth" name="method" className="field" defaultValue="card">
                      <option value="card">Card</option>
                      <option value="cash">Cash</option>
                      <option value="transfer">Bank transfer</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <Submit variant="outline" confirm="Record this payment?">Mark as paid</Submit>
              </form>
            )}
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
