import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Empty, Flash, Pill, dt } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { toggleMessage } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Сообщения" };

export default async function Messages({ searchParams }: PageProps<"/admin/messages">) {
  await requireStaff();
  const sp = await searchParams;
  const showAll = sp.all === "1";
  const rows = await db.select().from(s.contactMessages).where(showAll ? undefined : eq(s.contactMessages.handled, false)).orderBy(desc(s.contactMessages.createdAt)).limit(200).all();
  const orderIds = new Map(
    (await db.select({ id: s.orders.id, number: s.orders.number }).from(s.orders).all()).map((o) => [o.number, o.id]),
  );
  return (
    <AdminPage title="Сообщения" description="Сообщения из формы обратной связи. Отвечайте по e-mail; у каждого сообщения указан язык клиента.">
      <Flash sp={sp} />
      <nav className="mb-5 flex gap-1.5">
        <Link href="/admin/messages" className={`rounded-full px-3 py-1.5 text-sm ${!showAll ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>Открытые</Link>
        <Link href="/admin/messages?all=1" className={`rounded-full px-3 py-1.5 text-sm ${showAll ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>Все</Link>
      </nav>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((m) => (
            <li key={m.id} className={`rounded-[10px] border bg-paper p-5 ${m.handled ? "border-line opacity-70" : "border-line-strong"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{m.name} <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to Vamos")}`} className="ml-1 text-sm font-normal text-court-700 underline-offset-4 hover:underline">{m.email}</a></p>
                  <p className="mt-0.5 text-xs text-ink-mute">{dt(m.createdAt)} · {m.locale.toUpperCase()}{m.topic ? ` · ${m.topic}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {m.orderNumber && (orderIds.get(m.orderNumber) ? <Link href={`/admin/orders/${orderIds.get(m.orderNumber)}`} className="font-mono text-xs underline">{m.orderNumber}</Link> : <span className="font-mono text-xs text-ink-mute">{m.orderNumber}</span>)}
                  {m.handled ? <Pill tone="green">обработано</Pill> : <Pill tone="optic">открыто</Pill>}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
              <form action={toggleMessage} className="mt-4 border-t border-line pt-3">
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="handled" value={m.handled ? "0" : "1"} />
                <Submit size="sm" variant={m.handled ? "ghost" : "outline"}>{m.handled ? "Открыть снова" : "Отметить как обработанное"}</Submit>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{showAll ? "Сообщений пока нет." : "Открытых сообщений нет."}</Empty>
      )}
    </AdminPage>
  );
}
