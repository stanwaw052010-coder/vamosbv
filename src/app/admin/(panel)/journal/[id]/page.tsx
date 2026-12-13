import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { deletePost, savePost } from "@/app/admin/actions/content";

export const metadata: Metadata = { title: "Article" };

export default async function PostEditor({ params, searchParams }: PageProps<"/admin/journal/[id]">) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const p = id === "new" ? null : await db.select().from(s.posts).where(eq(s.posts.id, Number(id))).get();
  if (id !== "new" && !p) notFound();
  const cover = p ? p.coverImage || (p.cover ? `/demo/posts/${p.slug}/1.svg` : null) : null;
  return (
    <AdminPage title={p ? p.title.en : "New article"} back={{ href: "/admin/journal", label: "Journal" }} actions={p?.status === "published" ? <a href={`/en/journal/${p.slug}`} target="_blank" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-ink">View ↗</a> : null}>
      <Flash sp={sp} />
      <form action={savePost} className="grid gap-6 xl:grid-cols-3">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <div className="space-y-5">
              <Localized name="title" label="Title" value={p?.title} required />
              <Localized name="excerpt" label="Excerpt" value={p?.excerpt} multiline rows={2} required />
              <Localized name="body" label="Text" value={p?.body} multiline rows={18} required hint="Markdown: ## heading, - list, **bold**, [link](/en/shop)" />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Publishing">
            <div className="space-y-4">
              <div>
                <Label htmlFor="st">Status</Label>
                <select id="st" name="status" defaultValue={p?.status ?? "draft"} className="field"><option value="published">Published</option><option value="draft">Draft</option></select>
              </div>
              <div><Label htmlFor="pd" hint="future date = scheduled">Publish date</Label><input id="pd" type="date" name="publishedAt" defaultValue={(p?.publishedAt ?? new Date()).toISOString().slice(0, 10)} className="field" /></div>
              <div><Label htmlFor="sl">Slug</Label><input id="sl" name="slug" defaultValue={p?.slug} placeholder="auto from title" className="field font-mono text-sm" /></div>
              <div>
                <Label htmlFor="tp">Topic</Label>
                <select id="tp" name="topic" defaultValue={p?.topic ?? "guide"} className="field">
                  {["guide", "technique", "gear", "news", "story"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <Submit className="w-full">Save article</Submit>
            </div>
          </Card>
          <Card title="Cover image">
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="mb-3 aspect-[16/10] w-full rounded-[6px] object-cover" />
            )}
            <input type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" aria-label="Cover image" />
          </Card>
        </div>
      </form>
      {p && (
        <form action={deletePost} className="mt-6">
          <input type="hidden" name="id" value={p.id} />
          <Submit variant="ghost" size="sm" confirm="Delete this article?">Delete article</Submit>
        </form>
      )}
    </AdminPage>
  );
}
