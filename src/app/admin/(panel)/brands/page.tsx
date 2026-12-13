import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { deleteBrand, saveBrand } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Бренды" };

export default async function Brands({ searchParams }: PageProps<"/admin/brands">) {
  await requireStaff();
  const sp = await searchParams;
  const rows = await db.select().from(s.brands).orderBy(asc(s.brands.position), asc(s.brands.name)).all();
  const counts = new Map((await db.select({ id: s.products.brandId, n: count() }).from(s.products).groupBy(s.products.brandId).all()).map((r) => [r.id, r.n]));
  const e = rows.find((b) => b.id === Number(sp.edit)) ?? null;
  return (
    <AdminPage title="Бренды" description="Демо-бренды вымышленные. Добавьте бренды, которые вы действительно продаёте (например Babolat, Yonex, Solinco, Luxilon, Signum Pro).">
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-5">
        <Card pad={false} className="h-fit xl:col-span-3">
          <ul className="divide-y divide-line">
            {rows.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/brands?edit=${b.id}`} className={`flex items-center gap-3 px-5 py-3 text-sm hover:bg-sand/40 ${e?.id === b.id ? "bg-sand/60" : ""}`}>
                  <span className="flex-1 font-medium">{b.name}</span>
                  <span className="font-mono text-xs text-ink-mute">{b.slug}</span>
                  <span className="w-24 text-right text-xs text-ink-mute tabular">товаров: {counts.get(b.id) ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={e ? `Редактирование: ${e.name}` : "Новый бренд"} className="h-fit xl:col-span-2">
          <form action={saveBrand} className="space-y-4" key={e?.id ?? "new"}>
            {e && <input type="hidden" name="id" value={e.id} />}
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="bn">Название</Label><input id="bn" name="name" defaultValue={e?.name} required className="field" /></div>
              <div><Label htmlFor="bs">Адрес (slug)</Label><input id="bs" name="slug" defaultValue={e?.slug} className="field font-mono text-sm" placeholder="авто" /></div>
              <div><Label htmlFor="bp">Порядок</Label><input id="bp" name="position" type="number" defaultValue={e?.position ?? 0} className="field" /></div>
            </div>
            <Localized name="description" label="Описание" value={e?.description} multiline rows={3} />
            <div className="flex items-center justify-between border-t border-line pt-4">
              <Submit>{e ? "Сохранить" : "Добавить бренд"}</Submit>
              {e && <Link href="/admin/brands" className="text-sm text-ink-mute hover:text-ink">Добавить новый бренд</Link>}
            </div>
          </form>
          {e && (
            <form action={deleteBrand} className="mt-4 border-t border-line pt-4">
              <input type="hidden" name="id" value={e.id} />
              <Submit variant="ghost" size="sm" confirm={`Удалить бренд ${e.name}?`}>Удалить бренд</Submit>
            </form>
          )}
        </Card>
      </div>
    </AdminPage>
  );
}
