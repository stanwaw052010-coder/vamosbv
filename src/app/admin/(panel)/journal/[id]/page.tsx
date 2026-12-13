import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label, ruText } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { deletePost, savePost } from "@/app/admin/actions/content";

export const metadata: Metadata = { title: "Статья" };

export default async function PostEditor({ params, searchParams }: PageProps<"/admin/journal/[id]">) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const p = id === "new" ? null : await db.select().from(s.posts).where(eq(s.posts.id, Number(id))).get();
  if (id !== "new" && !p) notFound();
  const cover = p ? p.coverImage || (p.cover ? `/demo/posts/${p.slug}/1.svg` : null) : null;
  return (
    <AdminPage title={p ? ruText(p.title) : "Новая статья"} back={{ href: "/admin/journal", label: "Блог" }} actions={p?.status === "published" ? <a href={`/ru/journal/${p.slug}`} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">Открыть на сайте ↗</a> : null}>
      <Flash sp={sp} />
      <form action={savePost} className="grid gap-6 xl:grid-cols-3">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <div className="space-y-5">
              <Localized name="title" label="Заголовок" value={p?.title} required />
              <Localized name="excerpt" label="Краткое описание" value={p?.excerpt} multiline rows={2} required />
              <Localized name="body" label="Текст" value={p?.body} multiline rows={18} required hint="Markdown: ## заголовок, - список, **жирный**, [ссылка](/ru/shop)" />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Публикация">
            <div className="space-y-4">
              <div>
                <Label htmlFor="st">Статус</Label>
                <select id="st" name="status" defaultValue={p?.status ?? "draft"} className="field"><option value="published">Опубликована</option><option value="draft">Черновик</option></select>
              </div>
              <div><Label htmlFor="pd" hint="дата в будущем = запланирована">Дата публикации</Label><input id="pd" type="date" name="publishedAt" defaultValue={(p?.publishedAt ?? new Date()).toISOString().slice(0, 10)} className="field" /></div>
              <div><Label htmlFor="sl">Адрес (slug)</Label><input id="sl" name="slug" defaultValue={p?.slug} placeholder="авто из заголовка" className="field font-mono text-sm" /></div>
              <div>
                <Label htmlFor="tp">Тема</Label>
                <select id="tp" name="topic" defaultValue={p?.topic ?? "guide"} className="field">
                  {Object.entries({ guide: "Гид", technique: "Техника", gear: "Снаряжение", news: "Новости", story: "Истории" }).map(([t, label]) => <option key={t} value={t}>{label}</option>)}
                </select>
              </div>
              <Submit className="w-full">Сохранить статью</Submit>
            </div>
          </Card>
          <Card title="Обложка">
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="mb-3 aspect-[16/10] w-full rounded-[6px] object-cover" />
            )}
            <input type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" aria-label="Обложка" />
          </Card>
        </div>
      </form>
      {p && (
        <form action={deletePost} className="mt-6">
          <input type="hidden" name="id" value={p.id} />
          <Submit variant="ghost" size="sm" confirm="Удалить эту статью?">Удалить статью</Submit>
        </form>
      )}
    </AdminPage>
  );
}
