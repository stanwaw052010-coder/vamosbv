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
import { JOB_ACTION, JOB_LABEL, JOB_NEXT, JOB_TONE } from "@/lib/admin/stringing";
import { AdminPage, Card, Flash, Label, Pill, actorRu, euro, dt, noteRu } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { addJobNote, changeJobStatus, markJobPaid } from "@/app/admin/actions/stringing";

export const metadata: Metadata = { title: "Запись на перетяжку" };

const LINE: Record<string, string> = { labour: "Работа", string: "Струна", overgrip: "Овергрип", stencil: "Логотип", express: "Срочно" };
const PAY_METHOD: Record<string, string> = { card: "карта", cash: "наличные", transfer: "перевод", other: "другое" };
const tension = (kg: number) => `${kg} кг · ${kgToLbs(kg)} lbs`;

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
      back={{ href: "/admin/stringing", label: "Перетяжка" }}
      title={j.number}
      description={<>Запись от {dt(j.createdAt)} · {j.locale.toUpperCase()} · {j.userId ? "зарегистрированный клиент" : "без регистрации"}</>}
      actions={
        <>
          {j.express && <Pill tone="optic" className="!text-sm"><Zap className="mr-1 h-3.5 w-3.5" />Срочно</Pill>}
          <Pill tone={JOB_TONE[j.status]} className="!text-sm">{JOB_LABEL[j.status]}</Pill>
          <Link href={`/admin/stringing/${j.id}/ticket`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">
            <Printer className="h-3.5 w-3.5" /> Печать квитанции
          </Link>
          <a href={stringingJobUrl(j).replace(site.url, "")} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">Как видит клиент ↗</a>
        </>
      }
    >
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Next step — the most used control, so it comes first. */}
          <Card title="Следующий шаг" description="Клиент получает письмо, когда ракетка получена, готова, выдана или запись отменена (снимите галочку, чтобы не отправлять).">
            {closed ? (
              <p className="text-sm text-ink-mute">Запись закрыта: «{JOB_LABEL[j.status]}».</p>
            ) : (
              <form action={changeJobStatus} className="space-y-4">
                <input type="hidden" name="id" value={j.id} />
                <div className="flex flex-wrap gap-2">
                  {options.map((st, i) => (
                    <Submit key={st} name="status" value={st} variant={st === "cancelled" ? "ghost" : i === 0 ? "primary" : "outline"} confirm={st === "cancelled" ? "Отменить эту запись?" : undefined}>
                      {JOB_ACTION[st]}
                    </Submit>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {j.returnMethod === "post" && (
                    <div>
                      <Label htmlFor="tr" hint="при отправке обратно">Трек-номер</Label>
                      <input id="tr" name="tracking" defaultValue={j.trackingNumber ?? ""} className="field font-mono" />
                    </div>
                  )}
                  <div className={j.returnMethod === "post" ? "" : "sm:col-span-2"}>
                    <Label htmlFor="nt" hint="внутренняя">Заметка</Label>
                    <input id="nt" name="note" className="field" />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-court-900" /> Отправить письмо клиенту</label>
              </form>
            )}
          </Card>

          <Card title={`Ракетки · ${j.rackets}`} pad={false}>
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
                        <dt className="text-xs text-ink-mute">{i.mode === "hybrid" ? "Продольные" : "Струна"}</dt>
                        <dd className="font-medium">
                          {i.mode === "advice" ? <>Подобрать с клиентом</> : i.mode === "own" ? <>Своя струна клиента: {i.ownString}</> : i.mains?.productId ? <Link href={`/admin/products/${i.mains.productId}`} className="hover:underline">{i.mains.name}</Link> : i.mains?.name}
                          {i.mode !== "own" && i.mains?.material && <span className="block text-xs font-normal text-ink-mute">{formatAttrValue("material", i.mains.material, "ru")}{i.mains.gauge && ` · ${i.mains.gauge} мм`}</span>}
                        </dd>
                      </div>
                      {i.mode === "hybrid" && (
                        <div>
                          <dt className="text-xs text-ink-mute">Поперечные</dt>
                          <dd className="font-medium">
                            {i.crosses?.productId ? <Link href={`/admin/products/${i.crosses.productId}`} className="hover:underline">{i.crosses.name}</Link> : i.crosses?.name}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-xs text-ink-mute">Натяжение{i.tensionMains === i.tensionCrosses ? "" : " продольных"}</dt>
                        <dd className="font-medium tabular">{i.mode === "advice" ? "по согласованию" : tension(i.tensionMains)}</dd>
                      </div>
                      {i.tensionMains !== i.tensionCrosses && (
                        <div>
                          <dt className="text-xs text-ink-mute">Натяжение поперечных</dt>
                          <dd className="font-medium tabular">{tension(i.tensionCrosses)}</dd>
                        </div>
                      )}
                      {i.mode !== "advice" && (
                        <div>
                          <dt className="text-xs text-ink-mute">Клиент указал в</dt>
                          <dd>{i.unit === "kg" ? "кг" : i.unit}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-xs text-ink-mute">Дополнительно</dt>
                        <dd>{[i.preStretch && "Предрастяжка", i.overgrip && "Овергрип", i.stencil && "Логотип на струнах"].filter(Boolean).join(" · ") || "—"}</dd>
                      </div>
                    </dl>
                    {i.notes && <p className="mt-3 rounded-[8px] bg-optic-soft px-3 py-2 text-sm"><span className="block text-xs font-medium text-court-800">Заметка для мастера</span>{i.notes}</p>}
                  </div>
                  <div className="text-right text-sm sm:min-w-[9rem]">
                    <p className="font-medium tabular">{euro(i.unitPrice * i.quantity)}</p>
                    <ul className="mt-1 space-y-0.5 text-xs text-ink-mute">
                      {i.lines.map((l, n) => (
                        <li key={n} className={l.onRequest ? "font-medium text-clay" : "tabular"}>
                          {LINE[l.kind]} {l.onRequest ? "цена уточняется" : euro(l.amount)}
                          {!l.onRequest && i.quantity > 1 && " ×" + i.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="ml-auto max-w-xs space-y-1 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-mute">Ракетки</dt><dd className="tabular">{euro(j.subtotal)}</dd></div>
              {j.returnShipping > 0 && <div className="flex justify-between"><dt className="text-ink-mute">Возврат почтой</dt><dd className="tabular">{euro(j.returnShipping)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 font-medium"><dt>Итого</dt><dd className="tabular">{euro(j.total)}{pendingString && " + струна"}</dd></div>
              {pendingString && <p className="pt-1 text-xs text-clay">Выбрана струна «по запросу»: её цены нет в этой сумме. Согласуйте цену с клиентом и укажите итоговую сумму в блоке «Оплата».</p>}
            </dl>
          </Card>

          <Card title="История" pad={false}>
            <ol className="divide-y divide-line">
              {events.map((e) => {
                const isNote = e.actor?.startsWith("note:");
                return (
                  <li key={e.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3 text-sm">
                    <span className="w-36 shrink-0 text-xs text-ink-mute tabular">{dt(e.createdAt)}</span>
                    <span className="min-w-0 flex-1">
                      {isNote ? <Pill tone="dark">Заметка</Pill> : <Pill tone={JOB_TONE[e.status]}>{JOB_LABEL[e.status]}</Pill>}
                      {e.note && <span className="ml-2 text-ink-soft">{noteRu(e.note)}</span>}
                    </span>
                    <span className="text-xs text-ink-mute">{actorRu(e.actor)}</span>
                  </li>
                );
              })}
            </ol>
            <form action={addJobNote} className="flex gap-2 border-t border-line p-4">
              <input type="hidden" name="id" value={j.id} />
              <input name="note" placeholder="Внутренняя заметка…" className="field !py-2 text-sm" aria-label="Внутренняя заметка" />
              <Submit variant="outline" size="sm">Добавить</Submit>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Клиент">
            <p className="font-medium">{j.customerName}</p>
            <p className="mt-1 text-sm"><a href={`mailto:${j.email}`} className="underline-offset-4 hover:underline">{j.email}</a></p>
            <p className="text-sm"><a href={`tel:${j.phone}`} className="underline-offset-4 hover:underline">{j.phone}</a></p>
            {j.notes && <p className="mt-4 rounded-[8px] bg-optic-soft px-3 py-2.5 text-sm"><span className="block text-xs font-medium text-court-800">Комментарий клиента</span>{j.notes}</p>}
          </Card>

          <Card title="Приём и выдача">
            <p className="flex items-center gap-2 text-sm font-medium">{j.dropOff === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}Приём: {j.dropOff === "store" ? "в магазине" : "почтой"}</p>
            {j.preferredDate && <p className="mt-1 text-sm text-ink-soft">Ожидается {j.preferredDate}</p>}
            <p className="mt-4 flex items-center gap-2 text-sm font-medium">{j.returnMethod === "store" ? <Store className="h-4 w-4 text-court-600" /> : <Truck className="h-4 w-4 text-court-600" />}Возврат: {j.returnMethod === "store" ? "забрать в магазине" : "почтой"}</p>
            {j.returnAddress && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {j.returnAddress.fullName}<br />{j.returnAddress.line1}{j.returnAddress.line2 ? <><br />{j.returnAddress.line2}</> : null}<br />{j.returnAddress.postalCode} {j.returnAddress.city}<br />{j.returnAddress.country}
              </p>
            )}
            {j.trackingNumber && <p className="mt-2 font-mono text-sm">{j.trackingNumber}</p>}
          </Card>

          <Card
            title="Оплата"
            description={
              j.paymentStatus === "paid"
                ? undefined
                : pendingString
                  ? "Перед записью оплаты добавьте к сумме ниже согласованную цену струны."
                  : "Оплата в магазине или при выдаче. Измените сумму, если итоговая цена отличается от предварительной."
            }
          >
            {j.paymentStatus === "paid" ? (
              <p className="text-sm">
                <Pill tone="green">Оплачено</Pill> <span className="ml-1.5 tabular">{euro(j.total)}</span>
                <span className="mt-1 block text-ink-mute">{PAY_METHOD[j.paymentMethod ?? ""] ?? j.paymentMethod} · {j.paidAt ? dt(j.paidAt) : ""}</span>
              </p>
            ) : (
              <form action={markJobPaid} className="space-y-3">
                <input type="hidden" name="id" value={j.id} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="amt">Сумма (€)</Label>
                    <input id="amt" name="amount" defaultValue={(j.total / 100).toFixed(2)} className="field tabular" inputMode="decimal" />
                  </div>
                  <div>
                    <Label htmlFor="mth">Способ</Label>
                    <select id="mth" name="method" className="field" defaultValue="card">
                      <option value="card">Карта</option>
                      <option value="cash">Наличные</option>
                      <option value="transfer">Банковский перевод</option>
                      <option value="other">Другое</option>
                    </select>
                  </div>
                </div>
                <Submit variant="outline" confirm="Записать эту оплату?">Отметить оплату</Submit>
              </form>
            )}
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
