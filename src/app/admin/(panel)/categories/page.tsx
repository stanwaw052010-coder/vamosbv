import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label, Pill, ruText } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { ButtonLink } from "@/components/ui/Button";
import { deleteCategory, saveCategory } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Категории" };

export default async function Categories({ searchParams }: PageProps<"/admin/categories">) {
  await requireStaff();
  const sp = await searchParams;
  const rows = await db.select().from(s.categories).orderBy(asc(s.categories.position), asc(s.categories.id)).all();
  const counts = new Map((await db.select({ id: s.products.categoryId, n: count() }).from(s.products).groupBy(s.products.categoryId).all()).map((r) => [r.id, r.n]));
  const top = rows.filter((c) => !c.parentId);
  const edit = sp.edit === "new" ? "new" : rows.find((c) => c.id === Number(sp.edit)) ?? null;
  const e = edit === "new" ? null : edit;
  return (
    <AdminPage title="Категории" description="Два уровня: основные категории видны в меню, подкатегории — как фильтры на их странице." actions={<ButtonLink href="/admin/categories?edit=new" size="sm"><Plus className="h-4 w-4" /> Новая категория</ButtonLink>}>
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-5">
        <Card pad={false} className="xl:col-span-3">
          <ul className="divide-y divide-line">
            {top.map((c) => (
              <li key={c.id}>
                <Row c={c} n={counts.get(c.id) ?? 0} active={e?.id === c.id} />
                {rows.filter((x) => x.parentId === c.id).map((sub) => <Row key={sub.id} c={sub} n={counts.get(sub.id) ?? 0} child active={e?.id === sub.id} />)}
              </li>
            ))}
          </ul>
        </Card>
        {edit && (
          <Card title={e ? `Редактирование «${ruText(e.name)}»` : "Новая категория"} className="h-fit xl:col-span-2">
            <form action={saveCategory} className="space-y-4" encType="multipart/form-data">
              {e && <input type="hidden" name="id" value={e.id} />}
              <Localized name="name" label="Название" value={e?.name} required />
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="slug">Адрес (slug)</Label><input id="slug" name="slug" defaultValue={e?.slug} className="field font-mono text-sm" placeholder="авто" /></div>
                <div>
                  <Label htmlFor="parent">Родительская</Label>
                  <select id="parent" name="parentId" defaultValue={e?.parentId ?? ""} className="field">
                    <option value="">— Основная категория</option>
                    {top.filter((t) => t.id !== e?.id).map((t) => <option key={t.id} value={t.id}>{ruText(t.name)}</option>)}
                  </select>
                </div>
                <div><Label htmlFor="pos">Порядок</Label><input id="pos" name="position" type="number" defaultValue={e?.position ?? 0} className="field" /></div>
                <label className="flex items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" name="visible" defaultChecked={e?.visible ?? true} className="h-4 w-4 accent-court-900" /> Видна на сайте</label>
              </div>
              <Localized name="description" label="Вступительный текст" value={e?.description} multiline rows={3} />
              <div><Label htmlFor="filters" hint="ключи характеристик через запятую">Фильтры</Label><input id="filters" name="filters" defaultValue={e?.filters.join(", ")} className="field font-mono text-sm" placeholder="headSize, weight, level" /></div>
              <div>
                <Label htmlFor="img" hint="необязательно, заменяет иллюстрацию">Картинка плитки</Label>
                {e?.image && (
                  <div className="mb-2 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.image} alt="" className="h-16 w-16 rounded-[6px] object-cover" />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeImage" className="h-4 w-4 accent-court-900" /> Убрать</label>
                  </div>
                )}
                <input id="img" type="file" name="image" accept="image/*" className="text-sm" />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                <Submit>Сохранить</Submit>
                <Link href="/admin/categories" className="text-sm text-ink-mute hover:text-ink">Отмена</Link>
              </div>
            </form>
            {e && (
              <form action={deleteCategory} className="mt-4 border-t border-line pt-4">
                <input type="hidden" name="id" value={e.id} />
                <Submit variant="ghost" size="sm" confirm="Удалить эту категорию?">Удалить категорию</Submit>
              </form>
            )}
          </Card>
        )}
      </div>
    </AdminPage>
  );
}

function Row({ c, n, child, active }: { c: typeof s.categories.$inferSelect; n: number; child?: boolean; active?: boolean }) {
  return (
    <Link href={`/admin/categories?edit=${c.id}`} className={`flex items-center gap-3 px-5 py-3 text-sm hover:bg-sand/40 ${active ? "bg-sand/60" : ""} ${child ? "pl-11" : ""}`}>
      <span className={`flex-1 ${child ? "text-ink-soft" : "font-medium"}`}>{child && <span className="mr-2 text-ink-mute">└</span>}{ruText(c.name)}</span>
      <span className="font-mono text-xs text-ink-mute">/{c.slug}</span>
      {!c.visible && <Pill tone="clay">скрыта</Pill>}
      <span className="w-24 text-right text-xs text-ink-mute tabular">товаров: {n}</span>
    </Link>
  );
}
