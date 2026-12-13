import "server-only";
import { asc } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { attributes } from "@/lib/catalog/attributes";
import type { AttrMeta } from "@/components/admin/ProductForm";

export async function categoryOptions() {
  const rows = await db.select().from(s.categories).orderBy(asc(s.categories.position)).all();
  const byId = new Map(rows.map((c) => [c.id, c]));
  return rows
    .map((c) => ({ id: c.id, label: c.parentId ? `${byId.get(c.parentId)?.name.en ?? "?"} › ${c.name.en}` : c.name.en, slug: c.slug, parent: c.parentId }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export const brandOptions = () => db.select({ id: s.brands.id, name: s.brands.name }).from(s.brands).orderBy(asc(s.brands.name)).all();

export function attributeMeta(): AttrMeta[] {
  return Object.values(attributes).map((a) => ({
    key: a.key,
    label: a.label.en,
    type: a.type,
    unit: a.unit,
    values: Object.entries(a.values ?? {}).map(([v, l]) => ({ v, label: l.en })),
  }));
}
