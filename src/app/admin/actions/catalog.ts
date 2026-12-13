"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { readLocalized, slugify } from "@/lib/admin/forms";
import { saveImageUpload } from "@/lib/admin/uploads";

const done = (path: string, msg: string, error = false) => redirect(`${path}${path.includes("?") ? "&" : "?"}${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);

/** Inventory: saves every changed stock field of the submitted page at once. */
export async function saveStock(form: FormData) {
  const user = await requireStaff();
  const back = String(form.get("back") || "/admin/inventory");
  let changed = 0;
  await db.transaction(async (tx) => {
    for (const [k, v] of form.entries()) {
      if (!k.startsWith("stock:")) continue;
      const id = Number(k.slice(6));
      const next = Math.max(0, Math.floor(Number(v)));
      const prev = Number(form.get(`prev:${id}`));
      if (!Number.isFinite(next) || next === prev) continue;
      await tx.update(s.productVariants).set({ stock: next }).where(eq(s.productVariants.id, id)).run();
      changed++;
    }
  });
  console.info(`[inventory] ${user.email} updated ${changed} variant(s)`);
  revalidatePath("/", "layout");
  done(back.startsWith("/admin/inventory") ? back : "/admin/inventory", changed ? `Остатков обновлено: ${changed}.` : "Ничего не изменилось.");
}

export async function saveCategory(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id")) || null;
  const name = readLocalized(form, "name", 80);
  if (!name) done(id ? `/admin/categories?edit=${id}` : "/admin/categories?edit=new", "Введите название.", true);
  const slug = slugify(String(form.get("slug") || name!.en));
  const clash = await db.select({ id: s.categories.id }).from(s.categories).where(eq(s.categories.slug, slug)).get();
  if (clash && clash.id !== id) done(id ? `/admin/categories?edit=${id}` : "/admin/categories?edit=new", "Этот адрес уже занят другой категорией.", true);
  const parentId = Number(form.get("parentId")) || null;
  if (parentId && parentId === id) done("/admin/categories", "Категория не может быть родительской для самой себя.", true);
  if (parentId && id && (await db.select({ n: count() }).from(s.categories).where(eq(s.categories.parentId, id)).get())!.n)
    done(`/admin/categories?edit=${id}`, "У этой категории есть подкатегории, поэтому она должна остаться основной.", true);
  const values = {
    name: name!,
    slug,
    parentId,
    description: readLocalized(form, "description", 600),
    position: Number(form.get("position")) || 0,
    visible: form.get("visible") === "on",
    filters: String(form.get("filters") ?? "").split(",").map((x) => x.trim()).filter(Boolean),
    updatedAt: new Date(),
  };
  let catId = id;
  if (id) await db.update(s.categories).set(values).where(eq(s.categories.id, id)).run();
  else catId = (await db.insert(s.categories).values(values).returning({ id: s.categories.id }).get()).id;
  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    const res = await saveImageUpload(file, "categories");
    if ("error" in res) done(`/admin/categories?edit=${catId}`, `Картинка: ${res.error}`, true);
    else await db.update(s.categories).set({ image: res.url }).where(eq(s.categories.id, catId!)).run();
  }
  if (form.get("removeImage") === "on") await db.update(s.categories).set({ image: null }).where(eq(s.categories.id, catId!)).run();
  revalidatePath("/", "layout");
  done("/admin/categories", "Категория сохранена.");
}

export async function deleteCategory(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const products = (await db.select({ n: count() }).from(s.products).where(eq(s.products.categoryId, id)).get())!.n;
  const children = (await db.select({ n: count() }).from(s.categories).where(eq(s.categories.parentId, id)).get())!.n;
  if (products || children) done("/admin/categories", `Сначала перенесите ${products ? `товары (${products})` : ""}${products && children ? " и " : ""}${children ? `подкатегории (${children})` : ""} или просто скройте категорию.`, true);
  await db.delete(s.categories).where(eq(s.categories.id, id)).run();
  revalidatePath("/", "layout");
  done("/admin/categories", "Категория удалена.");
}

export async function saveBrand(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id")) || null;
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (!name) done("/admin/brands", "Введите название бренда.", true);
  const slug = slugify(String(form.get("slug") || name));
  const clash = await db.select({ id: s.brands.id }).from(s.brands).where(eq(s.brands.slug, slug)).get();
  if (clash && clash.id !== id) done("/admin/brands", "Этот адрес уже занят другим брендом.", true);
  const values = { name, slug, description: readLocalized(form, "description", 600), position: Number(form.get("position")) || 0, updatedAt: new Date() };
  if (id) await db.update(s.brands).set(values).where(eq(s.brands.id, id)).run();
  else await db.insert(s.brands).values(values).run();
  revalidatePath("/", "layout");
  done("/admin/brands", "Бренд сохранён.");
}

export async function deleteBrand(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const n = (await db.select({ n: count() }).from(s.products).where(eq(s.products.brandId, id)).get())!.n;
  if (n) done("/admin/brands", `У этого бренда ещё есть товары (${n}).`, true);
  await db.delete(s.brands).where(eq(s.brands.id, id)).run();
  revalidatePath("/", "layout");
  done("/admin/brands", "Бренд удалён.");
}

export async function moderateReview(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const op = String(form.get("op"));
  const back = String(form.get("back") || "/admin/reviews");
  if (op === "delete") await db.delete(s.reviews).where(eq(s.reviews.id, id)).run();
  else if (op === "approved" || op === "rejected" || op === "pending") await db.update(s.reviews).set({ status: op, updatedAt: new Date() }).where(eq(s.reviews.id, id)).run();
  revalidatePath("/", "layout");
  done(back.startsWith("/admin/reviews") ? back : "/admin/reviews", op === "delete" ? "Отзыв удалён." : ({ approved: "Отзыв одобрен.", rejected: "Отзыв отклонён.", pending: "Отзыв возвращён на проверку." } as Record<string, string>)[op] ?? "Готово.");
}

export async function toggleMessage(form: FormData) {
  await requireStaff();
  const id = Number(form.get("id"));
  const handled = form.get("handled") === "1";
  await db.update(s.contactMessages).set({ handled }).where(eq(s.contactMessages.id, id)).run();
  revalidatePath("/admin", "layout");
  done("/admin/messages", handled ? "Отмечено как обработанное." : "Сообщение снова открыто.");
}
