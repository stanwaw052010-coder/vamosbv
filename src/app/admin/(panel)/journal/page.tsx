import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Empty, Flash, Pill, Table, day } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalAdmin({ searchParams }: PageProps<"/admin/journal">) {
  await requireStaff();
  const sp = await searchParams;
  const rows = await db.select().from(s.posts).orderBy(desc(s.posts.publishedAt)).all();
  const langs = (t: Record<string, string | undefined>) => ["en", "nl", "de", "fr", "ru"].filter((l) => t[l]?.trim());
  return (
    <AdminPage title="Journal" description="Articles for the blog. Translations are optional — missing languages fall back to English with a notice." actions={<ButtonLink href="/admin/journal/new" size="sm"><Plus className="h-4 w-4" /> New article</ButtonLink>}>
      <Flash sp={sp} />
      {rows.length ? (
        <Table>
          <thead><tr><th>Title</th><th>Languages</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/journal/${p.id}`} className="font-medium hover:underline">{p.title.en}</Link>{p.isDemo && <Pill className="ml-2">demo</Pill>}</td>
                <td className="font-mono text-xs uppercase text-ink-mute">{langs(p.body).join(" · ")}</td>
                <td className="whitespace-nowrap text-ink-mute">{day(p.publishedAt)}</td>
                <td><Pill tone={p.status === "published" ? (p.publishedAt > new Date() ? "optic" : "green") : "neutral"}>{p.status === "published" && p.publishedAt > new Date() ? "scheduled" : p.status}</Pill></td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>No articles yet.</Empty>
      )}
    </AdminPage>
  );
}
