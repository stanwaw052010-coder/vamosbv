import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { categoryOptions } from "@/lib/admin/catalog";
import { AdminPage, Empty, Flash, Pager, Pill, Table, PRODUCT_STATUS_LABEL, euro } from "@/components/admin/ui";
import { AutoSelect, Submit } from "@/components/admin/client";
import { ButtonLink } from "@/components/ui/Button";
import { bulkProductStatus } from "@/app/admin/actions/products";

export const metadata: Metadata = { title: "Товары" };
const PER = 30;

export default async function ProductsAdmin({ searchParams }: PageProps<"/admin/products">) {
  await requireStaff();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = str("q");
  const status = str("status");
  const cat = Number(str("category")) || 0;
  const demo = str("demo");
  const page = Math.max(1, Number(sp.p) || 1);
  const cats = await categoryOptions();
  const where: SQL[] = [];
  if (q) where.push(or(like(s.products.name, `%${q}%`), like(s.products.sku, `%${q}%`), like(s.products.slug, `%${q}%`))!);
  if (status === "active" || status === "draft" || status === "archived") where.push(eq(s.products.status, status));
  if (cat) where.push(inArray(s.products.categoryId, [cat, ...cats.filter((c) => c.parent === cat).map((c) => c.id)]));
  if (demo === "1") where.push(eq(s.products.isDemo, true));
  if (demo === "0") where.push(eq(s.products.isDemo, false));
  const cond = where.length ? and(...where) : undefined;
  const total = (await db.select({ n: sql<number>`count(*)` }).from(s.products).where(cond).get())!.n;
  const rows = await db
    .select({
      id: s.products.id,
      name: s.products.name,
      sku: s.products.sku,
      price: s.products.price,
      compareAt: s.products.compareAtPrice,
      status: s.products.status,
      isDemo: s.products.isDemo,
      brand: s.brands.name,
      categoryId: s.products.categoryId,
      stock: sql<number>`(select coalesce(sum(stock),0) from product_variants v where v.product_id = ${s.products.id})`,
      variants: sql<number>`(select count(*) from product_variants v where v.product_id = ${s.products.id})`,
      image: sql<string | null>`(select url from product_images i where i.product_id = ${s.products.id} order by position, id limit 1)`,
    })
    .from(s.products)
    .innerJoin(s.brands, eq(s.brands.id, s.products.brandId))
    .where(cond)
    .orderBy(desc(s.products.updatedAt), asc(s.products.name))
    .limit(PER)
    .offset((page - 1) * PER)
    .all();
  const catLabel = new Map(cats.map((c) => [c.id, c.label]));
  const qs = (o: Record<string, string | number>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, status, category: cat || "", demo, ...o })) if (v !== "" && !(k === "p" && Number(v) === 1)) u.set(k, String(v));
    return `/admin/products${u.size ? `?${u}` : ""}`;
  };
  return (
    <AdminPage title="Товары" description={`Всего: ${total}`} actions={<ButtonLink href="/admin/products/new" size="sm"><Plus className="h-4 w-4" /> Новый товар</ButtonLink>}>
      <Flash sp={sp} />
      <form className="mb-5 flex flex-wrap gap-2" action="/admin/products">
        <input name="q" defaultValue={q} placeholder="Название или артикул" className="field !w-60 !py-2 text-sm" aria-label="Поиск" />
        <AutoSelect name="category" defaultValue={cat || ""} className="field !w-auto !py-2 !pr-9 text-sm" aria-label="Категория">
          <option value="">Все категории</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </AutoSelect>
        <AutoSelect name="status" defaultValue={status} className="field !w-auto !py-2 !pr-9 text-sm" aria-label="Статус">
          <option value="">Любой статус</option>
          <option value="active">Активные</option>
          <option value="draft">Черновики</option>
          <option value="archived">В архиве</option>
        </AutoSelect>
        <AutoSelect name="demo" defaultValue={demo} className="field !w-auto !py-2 !pr-9 text-sm" aria-label="Демо">
          <option value="">Демо и настоящие</option>
          <option value="0">Настоящие товары</option>
          <option value="1">Демо-товары</option>
        </AutoSelect>
      </form>
      {rows.length ? (
        <form action={bulkProductStatus}>
          <Table>
            <thead>
              <tr><th className="w-8"><span className="sr-only">Выбрать</span></th><th>Товар</th><th>Категория</th><th className="!text-right">Цена</th><th className="!text-right">Остаток</th><th>Статус</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><input type="checkbox" name="ids" value={p.id} className="h-4 w-4 accent-court-900" aria-label={`Выбрать: ${p.name}`} /></td>
                  <td>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="h-12 w-10 shrink-0 overflow-hidden rounded-[4px] bg-sand">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium hover:underline">{p.name}</span>
                        <span className="block font-mono text-xs text-ink-mute">{p.brand} · {p.sku}{p.variants > 1 ? ` · вариантов: ${p.variants}` : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="max-w-[14rem] truncate text-ink-soft">{catLabel.get(p.categoryId)}</td>
                  <td className="text-right tabular">{p.compareAt && <span className="mr-1.5 text-xs text-ink-mute line-through">{euro(p.compareAt)}</span>}{p.price ? euro(p.price) : <span className="text-court-700">По запросу</span>}</td>
                  <td className="text-right"><Pill tone={p.stock === 0 ? "clay" : p.stock <= 3 ? "optic" : "neutral"}>{p.stock}</Pill></td>
                  <td className="whitespace-nowrap"><Pill tone={p.status === "active" ? "green" : p.status === "draft" ? "neutral" : "clay"}>{PRODUCT_STATUS_LABEL[p.status] ?? p.status}</Pill>{p.isDemo && <Pill className="ml-1.5">демо</Pill>}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-mute">С выбранными:</span>
            <select name="status" className="field !w-auto !py-1.5 !pr-9 text-sm" aria-label="Новый статус" defaultValue="draft">
              <option value="active">Сделать активными</option>
              <option value="draft">В черновики</option>
              <option value="archived">В архив</option>
            </select>
            <Submit variant="outline" size="sm">Применить</Submit>
          </div>
        </form>
      ) : (
        <Empty>Товары не найдены. <Link href="/admin/products/new" className="underline">Создать товар</Link>.</Empty>
      )}
      <Pager page={page} pages={Math.ceil(total / PER)} href={(p) => qs({ p })} />
    </AdminPage>
  );
}
