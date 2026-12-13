import type { Metadata } from "next";
import { desc, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireAdminRole } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label, Pill, Table, ROLE_LABEL, day } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { createStaff, setUserRole } from "@/app/admin/actions/settings";

export const metadata: Metadata = { title: "Пользователи" };

export default async function Users({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireAdminRole();
  const sp = await searchParams;
  const rows = await db
    .select({ id: s.users.id, name: s.users.name, email: s.users.email, role: s.users.role, locale: s.users.locale, verifiedAt: s.users.emailVerifiedAt, createdAt: s.users.createdAt, orders: sql<number>`(select count(*) from orders o where o.user_id = ${s.users.id})` })
    .from(s.users)
    .orderBy(sql`case ${s.users.role} when 'admin' then 0 when 'staff' then 1 else 2 end`, desc(s.users.createdAt))
    .limit(500)
    .all();
  return (
    <AdminPage title="Пользователи и сотрудники" description="Администратор управляет всем, включая настройки и пользователей. Сотрудник работает с заказами, товарами, отзывами и сообщениями. Покупатели подтверждают e-mail по ссылке из письма при регистрации; после этого к аккаунту привязываются их прежние заказы без регистрации.">
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead><tr><th>Имя</th><th>E-mail</th><th>E-mail подтверждён</th><th>Регистрация</th><th className="!text-right">Заказы</th><th>Роль</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.name}{u.id === me.id && <Pill className="ml-2">вы</Pill>}</td>
                  <td className="text-ink-soft">{u.email}</td>
                  <td>{u.verifiedAt ? <Pill tone="green">да</Pill> : <Pill>ещё нет</Pill>}</td>
                  <td className="whitespace-nowrap text-ink-mute">{day(u.createdAt)}</td>
                  <td className="text-right tabular">{u.orders}</td>
                  <td>
                    {u.id === me.id ? (
                      <Pill tone="dark">{ROLE_LABEL[u.role] ?? u.role}</Pill>
                    ) : (
                      <form action={setUserRole} className="flex items-center gap-1.5">
                        <input type="hidden" name="id" value={u.id} />
                        <select name="role" defaultValue={u.role} className="field !w-auto !py-1 !pr-8 text-xs" aria-label={`Роль: ${u.email}`}>
                          <option value="customer">{ROLE_LABEL.customer}</option>
                          <option value="staff">{ROLE_LABEL.staff}</option>
                          <option value="admin">{ROLE_LABEL.admin}</option>
                        </select>
                        <Submit size="sm" variant="ghost" confirm={`Сменить роль для ${u.email}?`}>Сохранить</Submit>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <Card title="Добавить сотрудника" className="h-fit">
          <form action={createStaff} className="space-y-4">
            <div><Label htmlFor="u-name">Имя</Label><input id="u-name" name="name" required className="field" /></div>
            <div><Label htmlFor="u-email">E-mail</Label><input id="u-email" name="email" type="email" required className="field" /></div>
            <div><Label htmlFor="u-pw" hint="не меньше 10 символов">Временный пароль</Label><input id="u-pw" name="password" type="text" minLength={10} required className="field font-mono" autoComplete="off" /></div>
            <div>
              <Label htmlFor="u-role">Роль</Label>
              <select id="u-role" name="role" className="field" defaultValue="staff"><option value="staff">{ROLE_LABEL.staff}</option><option value="admin">{ROLE_LABEL.admin}</option></select>
            </div>
            <Submit>Создать аккаунт</Submit>
          </form>
        </Card>
      </div>
    </AdminPage>
  );
}
