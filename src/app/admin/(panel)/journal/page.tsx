import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Empty, Flash, Pill, Table, day, ruText } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Блог" };

export default async function JournalAdmin({ searchParams }: PageProps<"/admin/journal">) {
  await requireStaff();
  const sp = await searchParams;
  const rows = await db.select().from(s.posts).orderBy(desc(s.posts.publishedAt)).all();
  const langs = (t: Record<string, string | undefined>) => ["en", "nl", "de", "fr", "ru"].filter((l) => t[l]?.trim());
  return (
    <AdminPage title="Блог" description="Статьи для блога. Переводы необязательны — если языка нет, показывается английский текст с пометкой." actions={<ButtonLink href="/admin/journal/new" size="sm"><Plus className="h-4 w-4" /> Новая статья</ButtonLink>}>
      <Flash sp={sp} />
      {rows.length ? (
        <Table>
          <thead><tr><th>Заголовок</th><th>Языки</th><th>Дата</th><th>Статус</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/journal/${p.id}`} className="font-medium hover:underline">{ruText(p.title)}</Link>{p.isDemo && <Pill className="ml-2">демо</Pill>}</td>
                <td className="font-mono text-xs uppercase text-ink-mute">{langs(p.body).join(" · ")}</td>
                <td className="whitespace-nowrap text-ink-mute">{day(p.publishedAt)}</td>
                <td><Pill tone={p.status === "published" ? (p.publishedAt > new Date() ? "optic" : "green") : "neutral"}>{p.status === "published" && p.publishedAt > new Date() ? "запланирована" : p.status === "published" ? "опубликована" : "черновик"}</Pill></td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>Статей пока нет.</Empty>
      )}
    </AdminPage>
  );
}
