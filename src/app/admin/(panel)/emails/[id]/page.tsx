import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Pill, dt } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Email" };

export default async function EmailView({ params }: PageProps<"/admin/emails/[id]">) {
  await requireStaff();
  const m = await db.select().from(s.emailOutbox).where(eq(s.emailOutbox.id, Number((await params).id))).get();
  if (!m) notFound();
  return (
    <AdminPage title={m.subject} back={{ href: "/admin/emails", label: "Email log" }} description={<>To {m.to} · {dt(m.createdAt)} · <Pill tone={m.status === "sent" ? "green" : m.status === "failed" ? "clay" : "neutral"}>{m.status}</Pill></>}>
      {m.error && <p className="mb-5 rounded-[8px] bg-clay-soft px-4 py-3 font-mono text-xs text-clay-deep">{m.error}</p>}
      <Card pad={false}>
        {/* Sandboxed preview: no scripts, no same-origin access. */}
        <iframe title="Email preview" srcDoc={m.html} sandbox="" className="h-[75vh] w-full rounded-[10px] bg-chalk" />
      </Card>
    </AdminPage>
  );
}
