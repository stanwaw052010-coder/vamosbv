import type { Metadata } from "next";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Empty, Table, euro } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Отчёты" };

// Single-series columns: one brand green, validated for chroma and contrast on the paper surface.
const BAR = "#2f7a4f";

function niceMax(v: number) {
  if (v <= 0) return 100_00;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * exp).find((m) => v / m <= 4)!;
  return Math.ceil(v / step) * step;
}
const compactEuro = (cents: number) => {
  const e = cents / 100;
  return e >= 10000 ? `€${Math.round(e / 1000)} тыс.` : `€${new Intl.NumberFormat("ru-RU").format(Math.round(e))}`;
};

export default async function Reports() {
  await requireStaff();
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const paid = and(eq(s.orders.paymentStatus, "paid"), gte(s.orders.createdAt, start));
  const monthKey = sql<string>`strftime('%Y-%m', ${s.orders.createdAt}, 'unixepoch')`;
  const byMonth = new Map(
    (await db.select({ m: monthKey, revenue: sql<number>`sum(${s.orders.total})`, n: sql<number>`count(*)` }).from(s.orders).where(paid).groupBy(monthKey).all()).map((r) => [r.m, r]),
  );
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const key = d.toISOString().slice(0, 7);
    const r = byMonth.get(key);
    return { key, label: new Intl.DateTimeFormat("ru-RU", { month: "short", timeZone: "UTC" }).format(d).replace(".", ""), full: new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" }).format(d), revenue: r?.revenue ?? 0, n: r?.n ?? 0 };
  });
  const totals = (await db.select({ revenue: sql<number>`coalesce(sum(${s.orders.total}),0)`, n: sql<number>`count(*)`, test: sql<number>`sum(case when ${s.orders.paymentProvider} = 'demo' then 1 else 0 end)` }).from(s.orders).where(paid).get())!;
  const units = (await db.select({ u: sql<number>`coalesce(sum(${s.orderItems.quantity}),0)` }).from(s.orderItems).innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId)).where(paid).get())!.u;
  const top = await db
    .select({ name: s.orderItems.name, units: sql<number>`sum(${s.orderItems.quantity})`, revenue: sql<number>`sum(${s.orderItems.quantity} * ${s.orderItems.unitPrice})` })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
    .where(paid)
    .groupBy(s.orderItems.productId, s.orderItems.name)
    .orderBy(desc(sql`sum(${s.orderItems.quantity} * ${s.orderItems.unitPrice})`))
    .limit(10)
    .all();
  const country = sql<string>`json_extract(${s.orders.shippingAddress}, '$.country')`;
  const byCountry = await db.select({ c: country, n: sql<number>`count(*)`, revenue: sql<number>`sum(${s.orders.total})` }).from(s.orders).where(paid).groupBy(country).orderBy(desc(sql`count(*)`)).all();
  const regions = new Intl.DisplayNames(["ru"], { type: "region" });

  const max = niceMax(Math.max(...months.map((m) => m.revenue)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const peak = months.reduce((a, b) => (b.revenue > a.revenue ? b : a), months[0]);
  const H = 220;

  const tiles = [
    { label: "Выручка", value: euro(totals.revenue) },
    { label: "Оплаченные заказы", value: String(totals.n) },
    { label: "Средний чек", value: totals.n ? euro(Math.round(totals.revenue / totals.n)) : "—" },
    { label: "Продано товаров", value: String(units) },
  ];

  return (
    <AdminPage title="Отчёты" description={`Оплаченные заказы за последние 12 месяцев (${months[0].full} – ${months[11].full}). Суммы с НДС.${totals.test ? ` В том числе тестовых заказов: ${totals.test}.` : ""}`}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-[10px] border border-line bg-paper p-5">
            <p className="text-[0.8125rem] text-ink-mute">{t.label}</p>
            <p className="mt-2 text-[1.9rem] font-medium tracking-[-0.03em] tabular">{t.value}</p>
          </div>
        ))}
      </div>

      <Card title="Выручка по месяцам" className="mt-6">
        <figure aria-label="Выручка по месяцам за последние 12 месяцев">
          <div className="flex gap-3">
            {/* y-axis */}
            <div className="relative w-16 shrink-0 text-right text-[0.6875rem] text-ink-mute tabular" style={{ height: H }} aria-hidden>
              {ticks.map((t) => (
                <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%`, transform: "translateY(50%)" }}>{compactEuro(t)}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative" style={{ height: H }}>
                {ticks.map((t) => (
                  <div key={t} className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / max) * 100}%` }} aria-hidden />
                ))}
                <ol className="absolute inset-0 flex items-end">
                  {months.map((m) => {
                    const h = m.revenue ? Math.max(2, (m.revenue / max) * H) : 0;
                    return (
                      <li key={m.key} className="group relative flex h-full flex-1 items-end justify-center" tabIndex={0} aria-label={`${m.full}: ${euro(m.revenue)}, заказов: ${m.n}`}>
                        {m === peak && m.revenue > 0 && (
                          <span className="absolute text-[0.6875rem] font-medium text-ink tabular" style={{ bottom: h + 6 }}>{compactEuro(m.revenue)}</span>
                        )}
                        <span className="block w-full max-w-6 rounded-t-[4px]" style={{ height: h, background: BAR }} />
                        <span role="tooltip" className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-[6px] bg-court-950 px-2.5 py-1.5 text-xs text-chalk shadow-lg group-hover:block group-focus:block">
                          <span className="block font-medium">{m.full}</span>
                          <span className="block tabular">{euro(m.revenue)} · заказов: {m.n}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <ol className="mt-2 flex text-center text-[0.6875rem] text-ink-mute" aria-hidden>
                {months.map((m) => <li key={m.key} className="flex-1">{m.label}</li>)}
              </ol>
            </div>
          </div>
          <details className="mt-5 border-t border-line pt-4 text-sm">
            <summary className="cursor-pointer text-ink-soft">Показать таблицей</summary>
            <table className="admin-table mt-3 w-full">
              <thead><tr><th>Месяц</th><th className="!text-right">Заказы</th><th className="!text-right">Выручка</th></tr></thead>
              <tbody>
                {months.map((m) => <tr key={m.key}><td>{m.full}</td><td className="text-right tabular">{m.n}</td><td className="text-right tabular">{euro(m.revenue)}</td></tr>)}
              </tbody>
            </table>
          </details>
        </figure>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Лучшие товары" pad={false}>
          {top.length ? (
            <Table className="rounded-none border-0">
              <thead><tr><th>Товар</th><th className="!text-right">Штук</th><th className="!text-right">Выручка</th></tr></thead>
              <tbody>{top.map((t) => <tr key={t.name}><td>{t.name}</td><td className="text-right tabular">{t.units}</td><td className="text-right tabular">{euro(t.revenue)}</td></tr>)}</tbody>
            </Table>
          ) : (
            <div className="p-5"><Empty>За этот период оплаченных заказов нет.</Empty></div>
          )}
        </Card>
        <Card title="Заказы по странам" pad={false}>
          {byCountry.length ? (
            <Table className="rounded-none border-0">
              <thead><tr><th>Страна</th><th className="!text-right">Заказы</th><th className="!text-right">Выручка</th></tr></thead>
              <tbody>{byCountry.map((c) => <tr key={c.c}><td>{regions.of(c.c) ?? c.c}</td><td className="text-right tabular">{c.n}</td><td className="text-right tabular">{euro(c.revenue)}</td></tr>)}</tbody>
            </Table>
          ) : (
            <div className="p-5"><Empty>За этот период оплаченных заказов нет.</Empty></div>
          )}
        </Card>
      </div>
    </AdminPage>
  );
}
