import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/session";
import { getJobById } from "@/lib/stringing/server";
import { kgToLbs, racketName } from "@/lib/stringing/shared";
import { getSettings } from "@/lib/settings";
import { dt } from "@/components/admin/ui";
import { PrintButton } from "@/components/admin/client";

export const metadata: Metadata = { title: "Квитанция на перетяжку" };

/** A4 work ticket: one tag per racket, to keep with the racket while it is in the shop. */
export default async function Ticket({ params }: PageProps<"/admin/stringing/[id]/ticket">) {
  await requireStaff();
  const j = await getJobById(Number((await params).id));
  if (!j) notFound();
  const store = (await getSettings()).store;
  const tags = j.items.flatMap((i) => Array.from({ length: i.quantity }, (_, n) => ({ ...i, n: n + 1 })));
  const t = (kg: number) => `${kg} кг / ${kgToLbs(kg)} lbs`;
  return (
    <div className="mx-auto max-w-[210mm] p-6 print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-sm text-ink-mute">Распечатайте и разрежьте по пунктиру — по одной бирке на ракетку.</p>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 gap-0 border-l border-t border-dashed border-ink/40">
        {tags.map((i, k) => (
          <section key={k} className="break-inside-avoid border-b border-r border-dashed border-ink/40 p-5 text-[13px] leading-snug">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-mute">{store.legalName || "Vamos"} · перетяжка</p>
                <p className="mt-1 font-mono text-2xl font-semibold">{j.number}</p>
              </div>
              <div className="text-right">
                {j.express && <p className="rounded bg-court-900 px-2 py-0.5 text-xs font-semibold text-optic">СРОЧНО</p>}
                <p className="mt-1 text-xs text-ink-mute">
                  Ракетка {k + 1} / {tags.length}
                </p>
              </div>
            </div>
            <p className="mt-3 text-base font-semibold">
              {racketName(i.racketBrand, i.racketModel)}
            </p>
            <p className="text-ink-soft">
              {j.customerName} · {j.phone}
            </p>
            <table className="mt-3 w-full border-collapse">
              <tbody>
                <tr className="border-t border-ink/15">
                  <th className="w-24 py-1.5 text-left font-normal text-ink-mute">{i.mode === "hybrid" ? "Продольные" : "Струна"}</th>
                  <td className="py-1.5 font-medium">{i.mode === "advice" ? "ПОДОБРАТЬ С КЛИЕНТОМ" : i.mode === "own" ? `СВОЯ: ${i.ownString}` : withGauge(i.mains)}</td>
                </tr>
                {i.mode === "hybrid" && (
                  <tr className="border-t border-ink/15">
                    <th className="py-1.5 text-left font-normal text-ink-mute">Поперечные</th>
                    <td className="py-1.5 font-medium">{withGauge(i.crosses)}</td>
                  </tr>
                )}
                <tr className="border-t border-ink/15">
                  <th className="py-1.5 text-left font-normal text-ink-mute">Натяжение</th>
                  <td className="py-1.5 text-base font-semibold tabular">{i.mode === "advice" ? "по согласованию" : i.tensionMains === i.tensionCrosses ? t(i.tensionMains) : `Прод. ${t(i.tensionMains)} · Попер. ${t(i.tensionCrosses)}`}</td>
                </tr>
                <tr className="border-t border-ink/15">
                  <th className="py-1.5 text-left font-normal text-ink-mute">Дополнительно</th>
                  <td className="py-1.5">{[i.preStretch && "Предрастяжка", i.overgrip && "Овергрип", i.stencil && "Логотип на струнах"].filter(Boolean).join(" · ") || "—"}</td>
                </tr>
                <tr className="border-t border-ink/15">
                  <th className="py-1.5 text-left font-normal text-ink-mute">Возврат</th>
                  <td className="py-1.5">{j.returnMethod === "store" ? "Забрать в магазине" : `Почтой · ${j.returnAddress?.postalCode ?? ""} ${j.returnAddress?.city ?? ""}`}</td>
                </tr>
              </tbody>
            </table>
            {(i.notes || j.notes) && <p className="mt-2 border border-ink/20 p-2 text-[12px]">{[i.notes, j.notes].filter(Boolean).join(" — ")}</p>}
            <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-ink-mute">
              <p className="border-t border-ink/30 pt-1">Перетянул</p>
              <p className="border-t border-ink/30 pt-1">Дата</p>
            </div>
            <p className="mt-2 text-[10px] text-ink-mute">Запись от {dt(j.createdAt)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

/** String name plus gauge, unless the name already carries it ("Poly Tour 1.25"). */
function withGauge(s: { name: string; gauge?: string | null } | null | undefined): string {
  if (!s) return "";
  return s.gauge && !s.name.includes(s.gauge) ? `${s.name} (${s.gauge} мм)` : s.name;
}
