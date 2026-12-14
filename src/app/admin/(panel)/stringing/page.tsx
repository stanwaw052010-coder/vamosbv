import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { Store, Truck, Zap } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import type { StringingStatus } from "@/lib/db/schema";
import { requireStaff } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { hasStringOnRequest, kgToLbs, racketName } from "@/lib/stringing/shared";
import { AdminPage, Empty, Flash, Pager, Pill, Table, euro, dt } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { changeJobStatus } from "@/app/admin/actions/stringing";
import { JOB_ACTION, JOB_LABEL, JOB_NEXT, JOB_TONE } from "@/lib/admin/stringing";

export const metadata: Metadata = { title: "Перетяжка" };
const PER = 30;
const TABS: { v: string; label: string; statuses: StringingStatus[] | null }[] = [
  { v: "", label: "Активные", statuses: ["requested", "received", "in_progress"] },
  { v: "ready", label: "Готовы", statuses: ["ready"] },
  { v: "completed", label: "Выданы", statuses: ["completed"] },
  { v: "cancelled", label: "Отменены", statuses: ["cancelled"] },
  { v: "all", label: "Все", statuses: null },
];

export default async function StringingAdmin({ searchParams }: PageProps<"/admin/stringing">) {
  await requireStaff();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.v === sp.tab) ?? TABS[0];
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.p) || 1);
  const where: SQL[] = [];
  if (tab.statuses) where.push(inArray(s.stringingJobs.status, tab.statuses));
  if (q) where.push(or(like(s.stringingJobs.number, `%${q}%`), like(s.stringingJobs.email, `%${q}%`), like(s.stringingJobs.customerName, `%${q}%`), like(s.stringingJobs.phone, `%${q}%`), like(s.stringingJobs.items, `%${q}%`))!);
  const cond = where.length ? and(...where) : undefined;
  const total = (await db.select({ n: count() }).from(s.stringingJobs).where(cond).get())!.n;
  // To do: express first, then oldest first (first in, first out). Other tabs: newest first.
  const order = tab.v === "" ? [desc(s.stringingJobs.express), s.stringingJobs.createdAt] : [desc(s.stringingJobs.updatedAt)];
  const rows = await db.select().from(s.stringingJobs).where(cond).orderBy(...order).limit(PER).offset((page - 1) * PER).all();
  const counts = new Map((await db.select({ st: s.stringingJobs.status, n: count() }).from(s.stringingJobs).groupBy(s.stringingJobs.status).all()).map((r) => [r.st, r.n]));
  const tabCount = (t: (typeof TABS)[number]) => (t.statuses ? t.statuses.reduce((a, st) => a + (counts.get(st) ?? 0), 0) : [...counts.values()].reduce((a, b) => a + b, 0));
  const byStatus = (st: StringingStatus) => counts.get(st) ?? 0;
  const cfg = (await getSettings()).stringing;
  const qs = (o: Record<string, string | number>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ tab: tab.v, q, ...o })) if (v && !(k === "p" && Number(v) === 1)) u.set(k, String(v));
    const str = u.toString();
    return `/admin/stringing${str ? `?${str}` : ""}`;
  };
  const here = qs({ p: page });

  return (
    <AdminPage
      title="Перетяжка"
      description="Записи на перетяжку с сайта. Переводите каждую ракетку по шагам; клиент получает письмо, когда ракетка получена, готова, выдана или запись отменена."
      actions={
        <Link href="/admin/settings#stringing" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">
          Цены и опции
        </Link>
      }
    >
      <Flash sp={sp} />
      {!cfg.enabled && <p className="mb-5 rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">Онлайн-запись выключена в Настройки → Перетяжка.</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["requested", "received", "in_progress", "ready"] as const).map((st) => (
          <div key={st} className="rounded-[10px] border border-line bg-paper px-4 py-3">
            <p className="text-xs text-ink-mute">{JOB_LABEL[st]}</p>
            <p className="mt-1 text-2xl font-medium tabular">{byStatus(st)}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1.5" aria-label="Фильтр по статусу">
          {TABS.map((t) => (
            <Link key={t.v} href={qs({ tab: t.v, p: 1 })} aria-current={tab.v === t.v ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm transition-colors ${tab.v === t.v ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>
              {t.label} <span className="ml-1 opacity-60 tabular">{tabCount(t)}</span>
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" action="/admin/stringing">
          {tab.v && <input type="hidden" name="tab" value={tab.v} />}
          <input name="q" defaultValue={q} placeholder="Номер, имя, e-mail, телефон или ракетка" className="field !w-72 !py-2 text-sm" aria-label="Поиск записей" />
        </form>
      </div>

      <div className="mt-5">
        {rows.length ? (
          <Table>
            <thead>
              <tr>
                <th>Запись</th>
                <th>Клиент</th>
                <th>Ракетки и настройка</th>
                <th>Приём и выдача</th>
                <th>Статус</th>
                <th className="!text-right">Сумма</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((j) => {
                const next = JOB_NEXT[j.status][0];
                return (
                  <tr key={j.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/stringing/${j.id}`} className="font-mono text-[0.8125rem] font-medium hover:underline">{j.number}</Link>
                      <span className="block text-xs text-ink-mute">{dt(j.createdAt)}</span>
                      {j.express && <Pill tone="optic" className="mt-1"><Zap className="mr-1 h-3 w-3" />Срочно</Pill>}
                    </td>
                    <td>
                      <span className="block max-w-[12rem] truncate">{j.customerName}</span>
                      <span className="block max-w-[12rem] truncate text-xs text-ink-mute">{j.phone}</span>
                    </td>
                    <td className="max-w-[22rem]">
                      {j.items.map((i, k) => (
                        <span key={k} className="block truncate text-[0.8125rem]">
                          <span className="font-medium">{i.quantity > 1 && `${i.quantity}× `}{racketName(i.racketBrand, i.racketModel)}</span>
                          <span className="text-ink-mute">
                            {" — "}
                            {i.mode === "advice" ? "подобрать с клиентом" : i.mode === "own" ? `своя: ${i.ownString}` : i.mode === "hybrid" ? `${i.mains?.name} / ${i.crosses?.name}` : i.mains?.name}
                            {" · "}
                            {i.tensionMains === i.tensionCrosses ? `${i.tensionMains} кг` : `${i.tensionMains}/${i.tensionCrosses} кг`}
                            {i.unit === "lbs" && ` (${kgToLbs(i.tensionMains)} lbs)`}
                          </span>
                        </span>
                      ))}
                    </td>
                    <td className="whitespace-nowrap text-[0.8125rem] text-ink-soft">
                      <span className="flex items-center gap-1.5">{j.dropOff === "store" ? <Store className="h-3.5 w-3.5" /> : <Truck className="h-3.5 w-3.5" />}{j.dropOff === "store" ? "Магазин" : "Почта"} → {j.returnMethod === "store" ? "Магазин" : "Почта"}</span>
                      {j.preferredDate && <span className="block text-xs text-ink-mute">Ожидается {j.preferredDate}</span>}
                    </td>
                    <td>
                      <Pill tone={JOB_TONE[j.status]}>{JOB_LABEL[j.status]}</Pill>
                      {j.paymentStatus === "paid" && <Pill tone="green" className="ml-1">оплачено</Pill>}
                    </td>
                    <td className="text-right font-medium tabular">
                      {euro(j.total)}
                      {j.paymentStatus !== "paid" && hasStringOnRequest(j.items) && <span className="block text-xs font-normal text-clay">+ цена струны</span>}
                    </td>
                    <td className="text-right">
                      {next && next !== "cancelled" && (
                        <form action={changeJobStatus}>
                          <input type="hidden" name="id" value={j.id} />
                          <input type="hidden" name="status" value={next} />
                          <input type="hidden" name="notify" value="on" />
                          <input type="hidden" name="return" value={here} />
                          <Submit size="sm" variant="outline" className="whitespace-nowrap">→ {JOB_ACTION[next]}</Submit>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <Empty>{q ? "Записи не найдены." : tab.v === "" ? "Сейчас перетягивать нечего." : "Здесь записей нет."}</Empty>
        )}
        <Pager page={page} pages={Math.ceil(total / PER)} href={(p) => qs({ p })} />
      </div>
    </AdminPage>
  );
}
