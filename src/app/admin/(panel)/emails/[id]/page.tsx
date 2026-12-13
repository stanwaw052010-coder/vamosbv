import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Pill, dt } from "@/components/admin/ui";
import { emailErrorHint } from "@/lib/email/hints";

export const metadata: Metadata = { title: "Письмо" };

export default async function EmailView({ params }: PageProps<"/admin/emails/[id]">) {
  await requireStaff();
  const m = await db.select().from(s.emailOutbox).where(eq(s.emailOutbox.id, Number((await params).id))).get();
  if (!m) notFound();
  return (
    <AdminPage title={m.subject} back={{ href: "/admin/emails", label: "Журнал писем" }} description={<>Кому: {m.to} · {dt(m.createdAt)} · <Pill tone={m.status === "sent" ? "green" : m.status === "failed" ? "clay" : "neutral"}>{{ sent: "отправлено", logged: "не отправлено (нет SMTP)", failed: "ошибка" }[m.status] ?? m.status}</Pill></>}>
      {m.error && (
        <div className="mb-5 rounded-[8px] bg-clay-soft px-4 py-3 text-clay-deep">
          <p className="break-words font-mono text-xs">{m.error}</p>
          {emailErrorHint(m.error) && <p className="mt-2 text-sm">{emailErrorHint(m.error)}</p>}
        </div>
      )}
      <Card pad={false}>
        {/* Sandboxed preview: no scripts, no same-origin access. */}
        <iframe title="Просмотр письма" srcDoc={m.html} sandbox="" className="h-[75vh] w-full rounded-[10px] bg-chalk" />
      </Card>
    </AdminPage>
  );
}
