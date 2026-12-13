"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { readLocalized, slugify } from "@/lib/admin/forms";
import { deleteUpload, saveImageUpload } from "@/lib/admin/uploads";

const back = (path: string, msg: string, error = false) => redirect(`${path}?${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);

export async function savePost(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id")) || null;
  const self = id ? `/admin/journal/${id}` : "/admin/journal/new";
  const title = readLocalized(form, "title", 200);
  const excerpt = readLocalized(form, "excerpt", 400);
  const body = readLocalized(form, "body", 60000);
  if (!title || !excerpt || !body) back(self, "Заголовок, краткое описание и текст обязательны (хотя бы на английском).", true);
  const slug = slugify(String(form.get("slug") || title!.en));
  const clash = await db.select({ id: s.posts.id }).from(s.posts).where(eq(s.posts.slug, slug)).get();
  if (clash && clash.id !== id) back(self, "Этот адрес уже занят другой статьёй.", true);
  const date = String(form.get("publishedAt") ?? "");
  const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T08:00:00Z`) : new Date();
  const words = body!.en.split(/\s+/).length;
  const values = {
    slug,
    title: title!,
    excerpt: excerpt!,
    body: body!,
    topic: String(form.get("topic") || "guide").slice(0, 30),
    status: form.get("status") === "draft" ? ("draft" as const) : ("published" as const),
    readingMinutes: Math.max(1, Math.round(words / 200)),
    publishedAt,
    updatedAt: new Date(),
  };
  let postId = id;
  if (id) await db.update(s.posts).set(values).where(eq(s.posts.id, id)).run();
  else postId = (await db.insert(s.posts).values(values).returning({ id: s.posts.id }).get()).id;
  const file = form.get("cover");
  if (file instanceof File && file.size > 0) {
    const res = await saveImageUpload(file, "journal");
    if ("error" in res) back(`/admin/journal/${postId}`, `Cover: ${res.error}`, true);
    else {
      const prev = (await db.select({ c: s.posts.coverImage }).from(s.posts).where(eq(s.posts.id, postId!)).get())?.c;
      await db.update(s.posts).set({ coverImage: res.url }).where(eq(s.posts.id, postId!)).run();
      if (prev) await deleteUpload(prev);
    }
  }
  revalidatePath("/", "layout");
  back(`/admin/journal/${postId}`, "Статья сохранена.");
}

export async function deletePost(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const prev = (await db.select({ c: s.posts.coverImage }).from(s.posts).where(eq(s.posts.id, id)).get())?.c;
  await db.delete(s.posts).where(eq(s.posts.id, id)).run();
  if (prev) await deleteUpload(prev);
  revalidatePath("/", "layout");
  back("/admin/journal", "Статья удалена.");
}
