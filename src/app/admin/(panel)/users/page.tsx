import type { Metadata } from "next";
import { desc, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { requireAdminRole } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label, Pill, Table, day } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { createStaff, setUserRole } from "@/app/admin/actions/settings";

export const metadata: Metadata = { title: "Users & staff" };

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
    <AdminPage title="Users & staff" description="Admins manage everything incl. settings and users. Staff handle orders, products, reviews and messages. Customers confirm their email with a link sent at registration; their earlier guest orders are attached once they do.">
      <Flash sp={sp} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead><tr><th>Name</th><th>Email</th><th>Email confirmed</th><th>Joined</th><th className="!text-right">Orders</th><th>Role</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.name}{u.id === me.id && <Pill className="ml-2">you</Pill>}</td>
                  <td className="text-ink-soft">{u.email}</td>
                  <td>{u.verifiedAt ? <Pill tone="green">yes</Pill> : <Pill>not yet</Pill>}</td>
                  <td className="whitespace-nowrap text-ink-mute">{day(u.createdAt)}</td>
                  <td className="text-right tabular">{u.orders}</td>
                  <td>
                    {u.id === me.id ? (
                      <Pill tone="dark">{u.role}</Pill>
                    ) : (
                      <form action={setUserRole} className="flex items-center gap-1.5">
                        <input type="hidden" name="id" value={u.id} />
                        <select name="role" defaultValue={u.role} className="field !w-auto !py-1 !pr-8 text-xs" aria-label={`Role of ${u.email}`}>
                          <option value="customer">customer</option>
                          <option value="staff">staff</option>
                          <option value="admin">admin</option>
                        </select>
                        <Submit size="sm" variant="ghost" confirm={`Change the role of ${u.email}?`}>Set</Submit>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <Card title="Add a team member" className="h-fit">
          <form action={createStaff} className="space-y-4">
            <div><Label htmlFor="u-name">Name</Label><input id="u-name" name="name" required className="field" /></div>
            <div><Label htmlFor="u-email">Email</Label><input id="u-email" name="email" type="email" required className="field" /></div>
            <div><Label htmlFor="u-pw" hint="min. 10 characters">Temporary password</Label><input id="u-pw" name="password" type="text" minLength={10} required className="field font-mono" autoComplete="off" /></div>
            <div>
              <Label htmlFor="u-role">Role</Label>
              <select id="u-role" name="role" className="field" defaultValue="staff"><option value="staff">Staff</option><option value="admin">Admin</option></select>
            </div>
            <Submit>Create account</Submit>
          </form>
        </Card>
      </div>
    </AdminPage>
  );
}
