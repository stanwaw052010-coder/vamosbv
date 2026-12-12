import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { smtpConfigured } from "@/lib/email/send";
import { AdminPage, Empty, Pill, Table, dt } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Email log" };

export default async function Emails() {
  await requireStaff();
  const rows = db.select({ id: s.emailOutbox.id, to: s.emailOutbox.to, subject: s.emailOutbox.subject, kind: s.emailOutbox.kind, status: s.emailOutbox.status, error: s.emailOutbox.error, createdAt: s.emailOutbox.createdAt, orderId: s.emailOutbox.orderId }).from(s.emailOutbox).orderBy(desc(s.emailOutbox.id)).limit(200).all();
  return (
    <AdminPage
      title="Email log"
      description={smtpConfigured() ? "Every transactional email sent by the store." : "SMTP is not configured: emails are recorded here but not delivered. Add SMTP settings to the server environment to send them."}
    >
      {!smtpConfigured() && <p className="mb-5 rounded-[8px] bg-optic-soft px-4 py-3 text-sm text-court-900">Email delivery is off — customers do not receive order confirmations yet.</p>}
      {rows.length ? (
        <Table>
          <thead><tr><th>Date</th><th>To</th><th>Subject</th><th>Type</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap text-ink-mute">{dt(m.createdAt)}</td>
                <td className="max-w-[14rem] truncate">{m.to}</td>
                <td><Link href={`/admin/emails/${m.id}`} className="hover:underline">{m.subject}</Link></td>
                <td className="font-mono text-xs text-ink-mute">{m.kind}</td>
                <td><Pill tone={m.status === "sent" ? "green" : m.status === "failed" ? "clay" : "neutral"}>{m.status}</Pill>{m.error && <span className="ml-2 text-xs text-clay" title={m.error}>error</span>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>No emails yet.</Empty>
      )}
    </AdminPage>
  );
}
