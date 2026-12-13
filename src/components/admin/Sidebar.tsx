"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Boxes, Grid3x3, FileText, FolderTree, Inbox, LayoutDashboard, Mail, Menu, Package, Settings, ShoppingBag, Star, Tag, Users, X, ExternalLink, LogOut } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { adminLogout } from "@/app/admin/actions/auth";
import { cn } from "@/lib/cn";
import { ROLE_LABEL } from "@/components/admin/ui";

type Counts = { toFulfil: number; stringing: number; reviews: number; messages: number; lowStock: number };

export function Sidebar({ user, counts }: { user: { name: string; role: string }; counts: Counts }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const groups: { label: string; items: { href: string; label: string; icon: typeof Package; badge?: number; adminOnly?: boolean }[] }[] = [
    { label: "", items: [{ href: "/admin", label: "Обзор", icon: LayoutDashboard }] },
    {
      label: "Продажи",
      items: [
        { href: "/admin/orders", label: "Заказы", icon: ShoppingBag, badge: counts.toFulfil },
        { href: "/admin/stringing", label: "Перетяжка", icon: Grid3x3, badge: counts.stringing },
        { href: "/admin/messages", label: "Сообщения", icon: Inbox, badge: counts.messages },
        { href: "/admin/emails", label: "Журнал писем", icon: Mail },
      ],
    },
    {
      label: "Каталог",
      items: [
        { href: "/admin/products", label: "Товары", icon: Package },
        { href: "/admin/inventory", label: "Склад", icon: Boxes, badge: counts.lowStock },
        { href: "/admin/categories", label: "Категории", icon: FolderTree },
        { href: "/admin/brands", label: "Бренды", icon: Tag },
        { href: "/admin/reviews", label: "Отзывы", icon: Star, badge: counts.reviews },
      ],
    },
    { label: "Контент", items: [{ href: "/admin/journal", label: "Блог", icon: FileText }] },
    {
      label: "Магазин",
      items: [
        { href: "/admin/reports", label: "Отчёты", icon: BarChart3 },
        { href: "/admin/users", label: "Пользователи", icon: Users, adminOnly: true },
        { href: "/admin/settings", label: "Настройки", icon: Settings, adminOnly: true },
      ],
    },
  ];
  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Админка">
      {groups.map((g) => (
        <div key={g.label || "main"}>
          {g.label && <p className="mb-1.5 px-3 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-chalk/40">{g.label}</p>}
          <ul className="space-y-0.5">
            {g.items
              .filter((it) => !it.adminOnly || user.role === "admin")
              .map((it) => {
                const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex items-center gap-3 rounded-[7px] px-3 py-2 text-[0.875rem] transition-colors", active ? "bg-chalk/10 text-chalk" : "text-chalk/65 hover:bg-chalk/5 hover:text-chalk")}
                    >
                      <it.icon className={cn("h-4 w-4", active && "text-optic")} strokeWidth={1.6} />
                      <span className="flex-1">{it.label}</span>
                      {!!it.badge && <span className="rounded-full bg-optic px-1.5 py-px text-[0.6875rem] font-semibold text-court-950">{it.badge}</span>}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
  const foot = (
    <div className="space-y-1 border-t border-chalk/10 p-3">
      <a href="/" target="_blank" className="flex items-center gap-3 rounded-[7px] px-3 py-2 text-[0.875rem] text-chalk/65 hover:bg-chalk/5 hover:text-chalk">
        <ExternalLink className="h-4 w-4" strokeWidth={1.6} /> Открыть магазин
      </a>
      <div className="flex items-center gap-3 px-3 py-2">
        <Link href="/admin/account" className="flex min-w-0 flex-1 items-center gap-3 rounded-[6px] hover:opacity-80" title="Мой аккаунт">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-optic text-xs font-semibold text-court-950">{user.name.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-chalk">{user.name}</span>
            <span className="block text-xs text-chalk/45">{ROLE_LABEL[user.role] ?? user.role}</span>
          </span>
        </Link>
        <form action={adminLogout}>
          <button type="submit" className="rounded-[6px] p-1.5 text-chalk/55 hover:bg-chalk/10 hover:text-chalk" aria-label="Выйти" title="Выйти">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-court-950 px-4 text-chalk lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <LogoMark className="h-6 w-auto" gap="#12241a" ink="#f6f5ee" />
          <span className="text-sm font-medium">Админка</span>
        </Link>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Меню" className="rounded-[6px] p-2 hover:bg-chalk/10">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-court-950 text-chalk transition-transform duration-300 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <Link href="/admin" className="flex h-16 items-center gap-3 border-b border-chalk/10 px-6">
          <LogoMark className="h-7 w-auto" gap="#12241a" ink="#f6f5ee" />
          <span className="text-[0.9375rem] font-medium tracking-[0.02em]">Vamos <span className="text-chalk/45">Админка</span></span>
        </Link>
        {nav}
        {foot}
      </aside>
      {open && <button type="button" aria-label="Закрыть меню" className="fixed inset-0 z-30 bg-court-950/50 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
