import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, like, lte, or, sql, type SQL } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { formatOptionValue } from "@/lib/catalog/attributes";
import { LOW_STOCK } from "@/lib/admin/guard";
import { AdminPage, Empty, Flash, Pager, Pill, Table, PRODUCT_STATUS_LABEL } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { saveStock } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Склад" };
const PER = 60;

export default async function Inventory({ searchParams }: PageProps<"/admin/inventory">) {
  await requireStaff();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const low = sp.low === "1";
  const page = Math.max(1, Number(sp.p) || 1);
  const where: SQL[] = [eq(s.products.status, "active")];
  if (sp.all === "1") where.length = 0;
  if (q) where.push(or(like(s.products.name, `%${q}%`), like(s.productVariants.sku, `%${q}%`))!);
  if (low) where.push(lte(s.productVariants.stock, LOW_STOCK));
  const cond = where.length ? and(...where) : undefined;
  const total = (await db.select({ n: sql<number>`count(*)` }).from(s.productVariants).innerJoin(s.products, eq(s.products.id, s.productVariants.productId)).where(cond).get())!.n;
  const rows = await db
    .select({ id: s.productVariants.id, sku: s.productVariants.sku, value: s.productVariants.optionValue, stock: s.productVariants.stock, productId: s.products.id, name: s.products.name, optionKey: s.products.optionKey, status: s.products.status, demo: s.products.isDemo })
    .from(s.productVariants)
    .innerJoin(s.products, eq(s.products.id, s.productVariants.productId))
    .where(cond)
    .orderBy(asc(s.products.name), asc(s.productVariants.position))
    .limit(PER)
    .offset((page - 1) * PER)
    .all();
  const url = (o: Record<string, string | number>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, low: low ? "1" : "", all: sp.all === "1" ? "1" : "", ...o })) if (v !== "" && !(k === "p" && Number(v) === 1)) u.set(k, String(v));
    return `/admin/inventory${u.size ? `?${u}` : ""}`;
  };
  return (
    <AdminPage title="Склад" description="Остатки по вариантам. Оплаченные заказы списывают товар автоматически; при отмене или возврате его можно вернуть на склад.">
      <Flash sp={sp} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <form action="/admin/inventory" className="flex gap-2">
          {low && <input type="hidden" name="low" value="1" />}
          <input name="q" defaultValue={q} placeholder="Товар или артикул" className="field !w-60 !py-2 text-sm" aria-label="Поиск" />
        </form>
        <Link href={url({ low: low ? "" : "1", p: 1 })} className={`rounded-full px-3 py-1.5 text-sm ${low ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>Заканчиваются (≤ {LOW_STOCK})</Link>
        <Link href={url({ all: sp.all === "1" ? "" : "1", p: 1 })} className={`rounded-full px-3 py-1.5 text-sm ${sp.all === "1" ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink"}`}>Показать черновики и архив</Link>
      </div>
      {rows.length ? (
        <form action={saveStock}>
          <input type="hidden" name="back" value={url({ p: page })} />
          <Table>
            <thead><tr><th>Товар</th><th>Вариант</th><th>Артикул</th><th>Статус</th><th className="!text-right">Остаток</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/admin/products/${r.productId}`} className="hover:underline">{r.name}</Link>{r.demo && <Pill className="ml-2">демо</Pill>}</td>
                  <td className="text-ink-soft">{r.value ? formatOptionValue(r.optionKey, r.value, "ru") : "—"}</td>
                  <td className="font-mono text-xs text-ink-mute">{r.sku}</td>
                  <td>{r.stock === 0 ? <Pill tone="clay">нет в наличии</Pill> : r.stock <= LOW_STOCK ? <Pill tone="optic">мало</Pill> : <Pill tone="green">в наличии</Pill>}{r.status !== "active" && <Pill className="ml-1.5">{PRODUCT_STATUS_LABEL[r.status] ?? r.status}</Pill>}</td>
                  <td className="text-right">
                    <input type="hidden" name={`prev:${r.id}`} value={r.stock} />
                    <input name={`stock:${r.id}`} defaultValue={r.stock} inputMode="numeric" className="field !w-24 !py-1.5 text-right tabular" aria-label={`Остаток: ${r.sku}`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="sticky bottom-4 mt-4 flex justify-end"><Submit>Сохранить остатки</Submit></div>
        </form>
      ) : (
        <Empty>Ничего не найдено.</Empty>
      )}
      <Pager page={page} pages={Math.ceil(total / PER)} href={(p) => url({ p })} />
    </AdminPage>
  );
}
