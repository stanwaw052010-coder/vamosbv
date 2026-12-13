import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { emailSetup, smtpConfigured } from "@/lib/email/send";
import { ephemeralStorage } from "@/lib/storage";
import { AdminPage, Card, Empty, Pill, Table, dt } from "@/components/admin/ui";
import { TestEmailForm } from "@/components/admin/TestEmailForm";
import { emailErrorHint } from "@/lib/email/hints";

export const metadata: Metadata = { title: "Email log" };

export default async function Emails() {
  const user = await requireStaff();
  const mail = await emailSetup();
  const selfNotify = !!mail.notifyTo && !!mail.user && mail.notifyTo.toLowerCase() === mail.user.toLowerCase();
  const rows = await db.select({ id: s.emailOutbox.id, to: s.emailOutbox.to, subject: s.emailOutbox.subject, kind: s.emailOutbox.kind, status: s.emailOutbox.status, error: s.emailOutbox.error, createdAt: s.emailOutbox.createdAt, orderId: s.emailOutbox.orderId }).from(s.emailOutbox).orderBy(desc(s.emailOutbox.id)).limit(200).all();
  const lastFailure = rows.find((m) => m.status === "failed");
  return (
    <AdminPage
      title="Email log"
      description={smtpConfigured() ? "Every transactional email sent by the store." : "SMTP is not configured: emails are recorded here but not delivered. Add SMTP settings to the server environment to send them."}
    >
      {!smtpConfigured() && <p className="mb-5 rounded-[8px] bg-optic-soft px-4 py-3 text-sm text-court-900">Email delivery is off — customers do not receive order confirmations yet.</p>}
      <Card title="Delivery check" description="The settings this server uses to send email, and a test that shows the mail server's answer right away." className="mb-8">
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-mute">SMTP</dt>
            <dd className="mt-0.5">{mail.configured ? <Pill tone="green">configured</Pill> : <Pill tone="clay">not configured</Pill>}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-mute">Mail server</dt>
            <dd className="mt-0.5 font-mono text-[0.8125rem]">{mail.host ? `${mail.host}:${mail.port ?? "587"}` : "SMTP_HOST missing"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-mute">Sends as</dt>
            <dd className="mt-0.5 break-words">{mail.from ?? "SMTP_USER missing"}{mail.user && !mail.hasPassword && <span className="block text-xs text-clay">SMTP_PASSWORD missing</span>}</dd>
          </div>
          {mail.passwordCheck && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-xs text-ink-mute">Password (SMTP_PASSWORD)</dt>
              <dd className={mail.passwordCheck.ok ? "mt-0.5" : "mt-0.5 text-clay"}>{mail.passwordCheck.note}</dd>
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs text-ink-mute">New orders, bookings and contact messages are announced to</dt>
            <dd className="mt-0.5 break-words">
              {mail.notifyTo ?? "nobody (no store email)"}{" "}
              <span className="text-xs text-ink-mute">({mail.notifyFromEnv ? "STORE_NOTIFICATIONS_EMAIL" : "store email in Settings"})</span>
              {selfNotify && (
                <span className="mt-1 block text-xs text-ink-soft">
                  This is the same Gmail account that sends the emails. Gmail often files messages an account sends to itself under Sent or All mail instead of the Inbox. To get them in an inbox, set STORE_NOTIFICATIONS_EMAIL to another address (for example a personal one) and redeploy.
                </span>
              )}
            </dd>
          </div>
        </dl>
        <div className="mt-6 border-t border-line pt-5">
          <TestEmailForm defaultTo={/@store\.local$/i.test(user.email) ? "" : user.email} />
        </div>
      </Card>
      {ephemeralStorage && (
        <p className="mb-5 text-sm text-ink-mute">Preview hosting: every server instance keeps its own log, so this list can miss emails that another instance sent.</p>
      )}
      {lastFailure?.error && (
        <div className="mb-5 rounded-[10px] bg-clay-soft px-5 py-4 text-sm text-clay-deep">
          <p className="font-medium">Last failed email ({dt(lastFailure.createdAt)}, to {lastFailure.to}): the mail server answered</p>
          <p className="mt-1.5 break-words font-mono text-xs">{lastFailure.error}</p>
          {emailErrorHint(lastFailure.error) && <p className="mt-2">{emailErrorHint(lastFailure.error)}</p>}
        </div>
      )}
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
                <td><Pill tone={m.status === "sent" ? "green" : m.status === "failed" ? "clay" : "neutral"}>{m.status}</Pill>{m.error && <Link href={`/admin/emails/${m.id}`} className="ml-2 text-xs text-clay underline" title={m.error}>error</Link>}</td>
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
