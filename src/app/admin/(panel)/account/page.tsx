import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/session";
import { AdminPage, Card, Flash, Label, ROLE_LABEL } from "@/components/admin/ui";
import { Submit } from "@/components/admin/client";
import { changeOwnPassword } from "@/app/admin/actions/settings";

export const metadata: Metadata = { title: "Мой аккаунт" };

export default async function AdminAccount({ searchParams }: PageProps<"/admin/account">) {
  const me = await requireStaff();
  const sp = await searchParams;
  return (
    <AdminPage title="Мой аккаунт" description={`${me.name} · ${me.email} · ${ROLE_LABEL[me.role] ?? me.role}`}>
      <Flash sp={sp} />
      <Card title="Сменить пароль" className="max-w-lg">
        <form action={changeOwnPassword} className="space-y-4">
          <div><Label htmlFor="pw" hint="не меньше 10 символов">Новый пароль</Label><input id="pw" name="password" type="password" minLength={10} required autoComplete="new-password" className="field" /></div>
          <Submit>Сменить пароль</Submit>
        </form>
      </Card>
    </AdminPage>
  );
}
