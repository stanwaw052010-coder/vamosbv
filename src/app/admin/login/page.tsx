import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "@/components/brand/Logo";
import { AdminLoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Вход" };

export default async function AdminLogin({ searchParams }: PageProps<"/admin/login">) {
  const user = await getCurrentUser();
  const next = (await searchParams).next;
  if (user && (user.role === "admin" || user.role === "staff")) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-court-900 px-4 py-16">
      <div className="w-full max-w-sm rounded-[14px] bg-paper p-8 shadow-[0_30px_80px_-30px_rgb(10_25_17/0.6)]">
        <Logo className="text-[1.4rem]" />
        <h1 className="mt-8 text-2xl font-medium tracking-[-0.02em]">Админка магазина</h1>
        <p className="mt-1.5 text-sm text-ink-mute">Войдите с учётной записью администратора или сотрудника.</p>
        <div className="mt-8">
          <AdminLoginForm next={typeof next === "string" ? next : undefined} />
        </div>
        {process.env.NODE_ENV !== "production" && (
          <p className="mt-6 rounded-[8px] bg-optic-soft px-4 py-3 text-xs leading-relaxed text-court-900">
            Только для разработки: админ по умолчанию <span className="font-mono">admin@store.local</span> / <span className="font-mono">ChangeMe-2027!</span> (для рабочего магазина задайте ADMIN_EMAIL / ADMIN_PASSWORD).
          </p>
        )}
      </div>
    </main>
  );
}
