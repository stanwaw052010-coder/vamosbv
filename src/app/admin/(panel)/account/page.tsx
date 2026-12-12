import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { changeOwnPassword } from "@/app/admin/actions/settings";

export const metadata: Metadata = { title: "My account" };

export default async function AdminAccount({ searchParams }: PageProps<"/admin/account">) {
  const me = await requireStaff();
  const sp = await searchParams;
  return (
    <AdminPage title="My account" description={`${me.name} · ${me.email} · ${me.role}`}>
      <Flash sp={sp} />
      <Card title="Change password" className="max-w-lg">
        <form action={changeOwnPassword} className="space-y-4">
          <div><Label htmlFor="pw" hint="min. 10 characters">New password</Label><input id="pw" name="password" type="password" minLength={10} required autoComplete="new-password" className="field" /></div>
          <Submit>Change password</Submit>
        </form>
      </Card>
    </AdminPage>
  );
}
