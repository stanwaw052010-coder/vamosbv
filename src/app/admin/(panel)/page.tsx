import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";
import { smtpConfigured } from "@/lib/email/send";
import { LOW_STOCK } from "@/lib/admin/guard";
import { site } from "@/config/site";
import { ephemeralStorage, ephemeralUploads } from "@/lib/storage";
import { AdminPage, Card, Pill, Table, ORDER_LABEL, ORDER_TONE, euro, dt } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Обзор" };

export default async function Dashboard() {
  const user = await requireStaff();
  const since30 = new Date(Date.now() - 30 * 86400000);
  const paid = (await db
      .select({ revenue: sql<number>`coalesce(sum(${s.orders.total}),0)`, n: count() })
      .from(s.orders)
      .where(and(eq(s.orders.paymentStatus, "paid"), gte(s.orders.createdAt, since30)))
      .get())!;
  const toFulfil = (await db.select({ n: count() }).from(s.orders).where(inArray(s.orders.status, ["paid", "processing"])).get())!.n;
  const awaiting = (await db.select({ n: count() }).from(s.orders).where(eq(s.orders.status, "pending_payment")).get())!.n;
  const customers = (await db.select({ n: count() }).from(s.users).where(eq(s.users.role, "customer")).get())!.n;
  const recent = await db.select().from(s.orders).orderBy(desc(s.orders.createdAt)).limit(8).all();
  const low = await db
    .select({ id: s.productVariants.id, productId: s.products.id, name: s.products.name, sku: s.productVariants.sku, value: s.productVariants.optionValue, stock: s.productVariants.stock, demo: s.products.isDemo })
    .from(s.productVariants)
    .innerJoin(s.products, eq(s.products.id, s.productVariants.productId))
    .where(and(eq(s.products.status, "active"), lte(s.productVariants.stock, LOW_STOCK)))
    .orderBy(s.productVariants.stock)
    .limit(8)
    .all();
  const stringingOpen = (await db.select({ n: count() }).from(s.stringingJobs).where(inArray(s.stringingJobs.status, ["requested", "received", "in_progress"])).get())!.n;
  const stringingReady = (await db.select({ n: count() }).from(s.stringingJobs).where(eq(s.stringingJobs.status, "ready")).get())!.n;
  const demoProducts = (await db.select({ n: count() }).from(s.products).where(eq(s.products.isDemo, true)).get())!.n;
  const unpriced = (await db.select({ n: count() }).from(s.products).where(and(eq(s.products.price, 0), ne(s.products.status, "archived"))).get())!.n;
  const cfg = await getSettings();

  const checklist = [
    { done: !ephemeralStorage && !ephemeralUploads, label: "Хранение данных: база (Turso) и хранилище фото (Vercel Blob) или сервер с постоянным диском", href: null },
    { done: !!cfg.store.legalName && !!cfg.store.email && !!cfg.store.address && !!cfg.store.vatNumber, label: "Данные магазина (юр. название, адрес, номер НДС, e-mail)", href: "/admin/settings" },
    { done: cfg.stringing.confirmed, label: "Подтвердить цены и сроки перетяжки", href: "/admin/settings#stringing" },
    { done: cfg.shipping.confirmed, label: "Подтвердить тарифы доставки и порог бесплатной доставки", href: "/admin/settings#shipping" },
    { done: !!cfg.policies.returns && !!cfg.policies.terms && !!cfg.policies.privacy, label: "Опубликовать условия возврата, условия продажи и политику конфиденциальности", href: "/admin/settings#policies" },
    { done: activeProvider() === "stripe", label: "Подключить оплату (ключи Stripe в переменных окружения сервера)", href: null },
    { done: smtpConfigured(), label: "Подключить отправку писем (настройки SMTP в переменных окружения сервера)", href: "/admin/emails" },
    { done: !!process.env.INSTAGRAM_ACCESS_TOKEN, label: "Подключить ленту Instagram (токен доступа)", href: null },
    { done: unpriced === 0, label: `Указать цены и остатки для товаров «цена по запросу» (${unpriced})`, href: "/admin/products" },
    { done: demoProducts === 0, label: `Заменить демо-каталог настоящими товарами (осталось демо-товаров: ${demoProducts})`, href: "/admin/products?demo=1" },
    { done: !site.demoMode, label: "Выключить демо-режим (NEXT_PUBLIC_DEMO_MODE=false)", href: null },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const stats = [
    { label: "Выручка · 30 дней", value: euro(paid.revenue), sub: `оплаченных заказов: ${paid.n}` },
    { label: "К отправке", value: String(toFulfil), sub: "Оплачены или собираются", href: "/admin/orders?status=paid" },
    { label: "Перетяжка в работе", value: String(stringingOpen), sub: `готово к выдаче: ${stringingReady}`, href: "/admin/stringing" },
    { label: "Ожидают оплаты", value: String(awaiting), sub: "Ещё не оплачены", href: "/admin/orders?status=pending_payment" },
    { label: "Покупатели", value: String(customers), sub: "Зарегистрированные аккаунты", href: user.role === "admin" ? "/admin/users" : undefined },
  ];

  return (
    <AdminPage title={`Здравствуйте, ${user.name.split(" ")[0]}`} description="Заказы, остатки и что ещё нужно сделать перед запуском.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {stats.map((st) => {
          const body = (
            <>
              <p className="text-[0.8125rem] text-ink-mute">{st.label}</p>
              <p className="mt-3 text-[1.9rem] font-medium tracking-[-0.03em] tabular">{st.value}</p>
              <p className="mt-0.5 text-xs text-ink-mute">{st.sub}</p>
            </>
          );
          return st.href ? (
            <Link key={st.label} href={st.href} className="rounded-[10px] border border-line bg-paper p-5 transition-colors hover:border-ink">{body}</Link>
          ) : (
            <div key={st.label} className="rounded-[10px] border border-line bg-paper p-5">{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Последние заказы" actions={<Link href="/admin/orders" className="text-sm text-ink-soft hover:text-ink">Все заказы →</Link>} pad={false}>
            {recent.length ? (
              <table className="admin-table w-full text-sm">
                <thead><tr><th>Заказ</th><th>Покупатель</th><th>Дата</th><th>Статус</th><th className="!text-right">Сумма</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-[0.8125rem] underline-offset-4 hover:underline">{o.number}</Link></td>
                      <td className="max-w-[12rem] truncate">{o.customerName}</td>
                      <td className="whitespace-nowrap text-ink-mute">{dt(o.createdAt)}</td>
                      <td><Pill tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Pill></td>
                      <td className="text-right tabular">{euro(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-5 text-sm text-ink-mute">Заказов пока нет.</p>
            )}
          </Card>
          <Card title="Заканчиваются" description={`Активные варианты с остатком ${LOW_STOCK} шт. или меньше.`} actions={<Link href="/admin/inventory?low=1" className="text-sm text-ink-soft hover:text-ink">Склад →</Link>} pad={false}>
            {low.length ? (
              <Table className="rounded-none border-0">
                <thead><tr><th>Товар</th><th>Артикул</th><th className="!text-right">Остаток</th></tr></thead>
                <tbody>
                  {low.map((v) => (
                    <tr key={v.id}>
                      <td><Link href={`/admin/products/${v.productId}`} className="hover:underline">{v.name}</Link>{v.value && <span className="text-ink-mute"> · {v.value}</span>} {v.demo && <Pill className="ml-1">демо</Pill>}</td>
                      <td className="font-mono text-xs text-ink-mute">{v.sku}</td>
                      <td className="text-right"><Pill tone={v.stock === 0 ? "clay" : "optic"}>{v.stock}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="p-5 text-sm text-ink-mute">У всех активных вариантов остаток выше порога.</p>
            )}
          </Card>
        </div>
        <Card title="Чек-лист запуска" description={`Готово ${doneCount} из ${checklist.length}`}>
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-court-700" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
          <ul className="space-y-1">
            {checklist.map((c) => {
              const Icon = c.done ? CheckCircle2 : Circle;
              const inner = (
                <>
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${c.done ? "text-court-600" : "text-ink-mute"}`} />
                  <span className={c.done ? "text-ink-mute line-through decoration-ink-mute/40" : ""}>{c.label}</span>
                  {c.href && !c.done && <ArrowRight className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-mute" />}
                </>
              );
              return (
                <li key={c.label}>
                  {c.href && !c.done ? (
                    <Link href={c.href} className="flex gap-3 rounded-[6px] px-2 py-2 text-sm hover:bg-sand/50">{inner}</Link>
                  ) : (
                    <div className="flex gap-3 px-2 py-2 text-sm">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-mute">Ключи и пароли задаются в переменных окружения сервера (см. README), а не в этой панели и не в браузере.</p>
        </Card>
      </div>
    </AdminPage>
  );
}
