import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { emailSetup, smtpConfigured } from "@/lib/email/send";
import { ephemeralStorage } from "@/lib/storage";
import { AdminPage, Card, Empty, Pill, Table, ORDER_LABEL, dt } from "@/components/admin/ui";
import { JOB_LABEL } from "@/lib/admin/stringing";
import { TestEmailForm } from "@/components/admin/TestEmailForm";
import { emailErrorHint } from "@/lib/email/hints";

export const metadata: Metadata = { title: "Журнал писем" };

const STATUS: Record<string, string> = { sent: "отправлено", logged: "не отправлено (нет SMTP)", failed: "ошибка" };
const KIND: Record<string, string> = {
  order_confirmation: "Подтверждение заказа",
  order_received: "Заказ принят (без оплаты)",
  staff_new_order: "Новый заказ (магазину)",
  stringing_booked: "Запись на перетяжку",
  staff_stringing: "Новая запись (магазину)",
  password_reset: "Сброс пароля",
  verify_email: "Подтверждение e-mail",
  contact: "Сообщение (магазину)",
  test: "Тестовое письмо",
};
function kindLabel(kind: string) {
  if (KIND[kind]) return KIND[kind];
  if (kind.startsWith("status_")) return `Статус заказа: ${ORDER_LABEL[kind.slice(7)] ?? kind.slice(7)}`;
  if (kind.startsWith("stringing_")) return `Перетяжка: ${JOB_LABEL[kind.slice(10) as keyof typeof JOB_LABEL] ?? kind.slice(10)}`;
  return kind;
}

export default async function Emails() {
  const user = await requireStaff();
  const mail = await emailSetup();
  const selfNotify = !!mail.notifyTo && !!mail.user && mail.notifyTo.toLowerCase() === mail.user.toLowerCase();
  const rows = await db.select({ id: s.emailOutbox.id, to: s.emailOutbox.to, subject: s.emailOutbox.subject, kind: s.emailOutbox.kind, status: s.emailOutbox.status, error: s.emailOutbox.error, createdAt: s.emailOutbox.createdAt, orderId: s.emailOutbox.orderId }).from(s.emailOutbox).orderBy(desc(s.emailOutbox.id)).limit(200).all();
  const lastFailure = rows.find((m) => m.status === "failed");
  return (
    <AdminPage
      title="Журнал писем"
      description={smtpConfigured() ? "Все письма, которые отправил магазин." : "SMTP не настроен: письма записываются сюда, но не отправляются. Чтобы они уходили, добавьте настройки SMTP в переменные окружения сервера."}
    >
      {!smtpConfigured() && <p className="mb-5 rounded-[8px] bg-optic-soft px-4 py-3 text-sm text-court-900">Отправка писем выключена — покупатели пока не получают подтверждения заказов.</p>}
      <Card title="Проверка отправки" description="Настройки, с которыми сервер отправляет письма, и тест, который сразу показывает ответ почтового сервера." className="mb-8">
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-mute">SMTP</dt>
            <dd className="mt-0.5">{mail.configured ? <Pill tone="green">настроен</Pill> : <Pill tone="clay">не настроен</Pill>}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-mute">Почтовый сервер</dt>
            <dd className="mt-0.5 font-mono text-[0.8125rem]">{mail.host ? `${mail.host}:${mail.port ?? "587"}` : "не задан SMTP_HOST"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-mute">Отправитель</dt>
            <dd className="mt-0.5 break-words">{mail.from ?? "не задан SMTP_USER"}{mail.user && !mail.hasPassword && <span className="block text-xs text-clay">не задан SMTP_PASSWORD</span>}</dd>
          </div>
          {mail.passwordCheck && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-xs text-ink-mute">Пароль (SMTP_PASSWORD)</dt>
              <dd className={mail.passwordCheck.ok ? "mt-0.5" : "mt-0.5 text-clay"}>{mail.passwordCheck.note}</dd>
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs text-ink-mute">Уведомления о новых заказах, записях и сообщениях приходят на</dt>
            <dd className="mt-0.5 break-words">
              {mail.notifyTo ?? "никому (не указан e-mail магазина)"}{" "}
              <span className="text-xs text-ink-mute">({mail.notifyFromEnv ? "STORE_NOTIFICATIONS_EMAIL" : "e-mail магазина в Настройках"})</span>
              {selfNotify && (
                <span className="mt-1 block text-xs text-ink-soft">
                  Это тот же Gmail, с которого отправляются письма. Письма самому себе Gmail часто кладёт в «Отправленные» или «Вся почта», а не во «Входящие». Чтобы они приходили во «Входящие», укажите в STORE_NOTIFICATIONS_EMAIL другой адрес (например, личный) и сделайте Redeploy.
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
        <p className="mb-5 text-sm text-ink-mute">Демо-хостинг: у каждого экземпляра сервера свой журнал, поэтому здесь могут быть не все письма.</p>
      )}
      {lastFailure?.error && (
        <div className="mb-5 rounded-[10px] bg-clay-soft px-5 py-4 text-sm text-clay-deep">
          <p className="font-medium">Последнее неотправленное письмо ({dt(lastFailure.createdAt)}, на {lastFailure.to}): ответ почтового сервера</p>
          <p className="mt-1.5 break-words font-mono text-xs">{lastFailure.error}</p>
          {emailErrorHint(lastFailure.error) && <p className="mt-2">{emailErrorHint(lastFailure.error)}</p>}
        </div>
      )}
      {rows.length ? (
        <Table>
          <thead><tr><th>Дата</th><th>Кому</th><th>Тема</th><th>Тип</th><th>Статус</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap text-ink-mute">{dt(m.createdAt)}</td>
                <td className="max-w-[14rem] truncate">{m.to}</td>
                <td><Link href={`/admin/emails/${m.id}`} className="hover:underline">{m.subject}</Link></td>
                <td className="text-xs text-ink-mute" title={m.kind}>{kindLabel(m.kind)}</td>
                <td><Pill tone={m.status === "sent" ? "green" : m.status === "failed" ? "clay" : "neutral"}>{STATUS[m.status] ?? m.status}</Pill>{m.error && <Link href={`/admin/emails/${m.id}`} className="ml-2 text-xs text-clay underline" title={m.error}>подробнее</Link>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>Писем пока нет.</Empty>
      )}
    </AdminPage>
  );
}
