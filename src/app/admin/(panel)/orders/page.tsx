import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/db/schema";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Empty, Pager, Pill, Table, ORDER_LABEL, ORDER_TONE, PAYMENT_LABEL, euro, dt } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Заказы" };
const PER = 25;

export default async function OrdersAdmin({ searchParams }: PageProps<"/admin/orders">) {
  await requireStaff();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && (ORDER_STATUSES as string[]).includes(sp.status) ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.p) || 1);
  const where: SQL[] = [];
  if (status === "paid") where.push(inArray(s.orders.status, ["paid", "processing"]));
  else if (status) where.push(eq(s.orders.status, status as (typeof ORDER_STATUSES)[number]));
  if (q) where.push(or(like(s.orders.number, `%${q}%`), like(s.orders.email, `%${q}%`), like(s.orders.customerName, `%${q}%`))!);
  const cond = where.length ? and(...where) : undefined;
  const total = (await db.select({ n: count() }).from(s.orders).where(cond).get())!.n;
  const rows = await db.select().from(s.orders).where(cond).orderBy(desc(s.orders.createdAt)).limit(PER).offset((page - 1) * PER).all();
  const counts = new Map((await db.select({ st: s.orders.status, n: count() }).from(s.orders).groupBy(s.orders.status).all()).map((r) => [r.st, r.n]));
  const tabs = [
    { v: "", label: "Все", n: [...counts.values()].reduce((a, b) => a + b, 0) },
    { v: "paid", label: "К отправке", n: (counts.get("paid") ?? 0) + (counts.get("processing") ?? 0) },
    { v: "shipped", label: "Отправлены", n: counts.get("shipped") ?? 0 },
    { v: "delivered", label: "Доставлены", n: counts.get("delivered") ?? 0 },
    { v: "pending_payment", label: "Ожидают оплаты", n: counts.get("pending_payment") ?? 0 },
    { v: "cancelled", label: "Отменены", n: counts.get("cancelled") ?? 0 },
    { v: "refunded", label: "Возвраты", n: counts.get("refunded") ?? 0 },
  ];
  const qs = (o: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const all = { status, q, ...o };
    for (const [k, v] of Object.entries(all)) if (v && !(k === "p" && Number(v) === 1)) u.set(k, String(v));
    const str = u.toString();
    return `/admin/orders${str ? `?${str}` : ""}`;
  };
  return (
    <AdminPage title="Заказы" description="Заказ создаётся, когда покупатель переходит к оплате. Товар списывается со склада только после подтверждения оплаты.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1.5" aria-label="Фильтр по статусу">
          {tabs.map((t) => (
            <Link key={t.v} href={qs({ status: t.v, p: 1 })} aria-current={status === t.v ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm transition-colors ${status === t.v ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>
              {t.label} <span className="ml-1 opacity-60 tabular">{t.n}</span>
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Номер, e-mail или имя" className="field !w-64 !py-2 text-sm" aria-label="Поиск заказов" />
        </form>
      </div>
      <div className="mt-5">
        {rows.length ? (
          <Table>
            <thead>
              <tr><th>Заказ</th><th>Дата</th><th>Покупатель</th><th>Доставка</th><th>Оплата</th><th>Статус</th><th className="!text-right">Сумма</th></tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-[0.8125rem] font-medium hover:underline">{o.number}</Link></td>
                  <td className="whitespace-nowrap text-ink-mute">{dt(o.createdAt)}</td>
                  <td>
                    <span className="block max-w-[14rem] truncate">{o.customerName}</span>
                    <span className="block max-w-[14rem] truncate text-xs text-ink-mute">{o.email}</span>
                  </td>
                  <td className="max-w-[12rem] truncate text-ink-soft">{o.shippingMethod} · {o.shippingAddress.country}</td>
                  <td>
                    <Pill tone={o.paymentStatus === "paid" ? "green" : o.paymentStatus === "failed" ? "clay" : "neutral"}>{PAYMENT_LABEL[o.paymentStatus] ?? o.paymentStatus}</Pill>
                    {o.paymentProvider === "demo" && <span className="ml-1.5 text-xs text-ink-mute">демо</span>}{o.paymentProvider === "manual" && o.paymentStatus !== "paid" && <span className="ml-1.5 text-xs text-ink-mute">без онлайн-оплаты</span>}
                  </td>
                  <td><Pill tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Pill></td>
                  <td className="text-right font-medium tabular">{euro(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Empty>Заказы не найдены.</Empty>
        )}
        <Pager page={page} pages={Math.ceil(total / PER)} href={(p) => qs({ p })} />
      </div>
    </AdminPage>
  );
}
