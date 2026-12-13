"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid3x3, Heart, LayoutGrid, LogOut, Package, ShieldCheck, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/cn";

/** `staff`: the account may use the admin panel (staff or admin role), so the menu links to it. */
export function AccountNav({ staff = false }: { staff?: boolean }) {
  const { d, href, locale } = useI18n();
  const path = usePathname();
  const items = [
    { href: href("/account"), label: d.account.overview, icon: LayoutGrid, exact: true },
    { href: href("/account/orders"), label: d.account.orders, icon: Package },
    { href: href("/account/stringing"), label: d.account.stringing, icon: Grid3x3 },
    { href: href("/account/profile"), label: d.account.profile, icon: UserRound },
    { href: href("/wishlist"), label: d.wishlist.title, icon: Heart },
  ];
  return (
    <nav aria-label={d.account.title} className="-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {items.map((it) => {
          const active = it.exact ? path === it.href : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition-colors lg:rounded-[8px]",
                  active ? "bg-court-900 text-chalk" : "border border-line text-ink-soft hover:border-ink hover:text-ink lg:border-transparent lg:hover:bg-sand/60",
                )}
              >
                <it.icon className="h-4 w-4" strokeWidth={1.6} />
                {it.label}
              </Link>
            </li>
          );
        })}
        {staff && (
          <li className="lg:mt-4 lg:border-t lg:border-line lg:pt-4">
            <Link
              href="/admin"
              className="flex items-center gap-3 whitespace-nowrap rounded-full border border-line px-4 py-2.5 text-sm text-ink-soft transition-colors hover:border-ink hover:text-ink lg:rounded-[8px] lg:border-transparent lg:hover:bg-sand/60"
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              {d.account.adminPanel}
            </Link>
          </li>
        )}
        <li className={cn(!staff && "lg:mt-4 lg:border-t lg:border-line lg:pt-4")}>
          <form action={logout}>
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className="flex items-center gap-3 whitespace-nowrap rounded-full border border-line px-4 py-2.5 text-sm text-ink-soft transition-colors hover:border-clay hover:text-clay lg:w-full lg:rounded-[8px] lg:border-transparent">
              <LogOut className="h-4 w-4" strokeWidth={1.6} />
              {d.account.logout}
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
