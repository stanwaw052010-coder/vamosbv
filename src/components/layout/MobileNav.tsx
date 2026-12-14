"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Heart, User, X, Scale } from "lucide-react";
import type { CategoryNode } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useUI } from "@/lib/store/client";
import { Logo } from "@/components/brand/Logo";
import { locales, localeNames } from "@/lib/i18n/config";
import { setLocaleCookie, useLocaleHref } from "./LanguageSwitcher";
import { useSession } from "./Providers";
import { cn } from "@/lib/cn";

export function MobileNav({ categories, nav }: { categories: CategoryNode[]; nav: { sale: boolean; journal: boolean } }) {
  const { d, href, locale } = useI18n();
  const open = useUI((s) => s.menuOpen);
  const setOpen = useUI((s) => s.setMenuOpen);
  const [expanded, setExpanded] = useState<string | null>(null);
  const user = useSession();
  const toHref = useLocaleHref();
  const close = () => setOpen(false);
  const secondary = [
    { href: "/stringing", label: d.nav.stringing },
    { href: "/racket-finder", label: d.nav.racketFinder },
    ...(nav.sale ? [{ href: "/sale", label: d.nav.sale }] : []),
    ...(nav.journal ? [{ href: "/journal", label: d.nav.journal }] : []),
    { href: "/about", label: d.nav.about },
    { href: "/delivery", label: d.nav.delivery },
    { href: "/contact", label: d.nav.contact },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-court-950/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.nav
                className="fixed inset-y-0 left-0 z-[61] flex w-full max-w-[25rem] flex-col bg-chalk focus:outline-none"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex h-[var(--header-h)] items-center justify-between border-b border-line px-5">
                  <Dialog.Title asChild>
                    <Link href={href("/")} onClick={close} className="text-[1.3rem]">
                      <Logo />
                    </Link>
                  </Dialog.Title>
                  <Dialog.Close className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand" aria-label={d.common.close}>
                    <X className="h-5 w-5" strokeWidth={1.6} />
                  </Dialog.Close>
                </div>
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
                  <ul className="divide-y divide-line">
                    <li>
                      <Link href={href("/shop")} onClick={close} className="flex items-center py-4 text-xl font-medium tracking-[-0.01em]">
                        {d.nav.allProducts}
                      </Link>
                    </li>
                    {categories.map((c, i) => (
                      <motion.li key={c.slug} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.03, duration: 0.45 }}>
                        <div className="flex items-center">
                          <Link href={href(`/shop/${c.slug}`)} onClick={close} className="flex-1 py-4 text-xl font-medium tracking-[-0.01em]">
                            {c.name}
                          </Link>
                          {c.children.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setExpanded(expanded === c.slug ? null : c.slug)}
                              aria-expanded={expanded === c.slug}
                              aria-label={c.name}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand"
                            >
                              <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", expanded === c.slug && "rotate-180")} />
                            </button>
                          )}
                        </div>
                        <AnimatePresence initial={false}>
                          {expanded === c.slug && (
                            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                              {c.children.map((s) => (
                                <li key={s.slug}>
                                  <Link href={href(`/shop/${c.slug}/${s.slug}`)} onClick={close} className="block py-2 pl-4 text-ink-soft">
                                    {s.name}
                                  </Link>
                                </li>
                              ))}
                              <li className="h-3" />
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </motion.li>
                    ))}
                  </ul>
                  <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-[0.9375rem]">
                    {secondary.map((l) => (
                      <li key={l.href}>
                        <Link href={href(l.href)} onClick={close} className={cn("text-ink-soft hover:text-ink", l.href === "/sale" && "text-clay")}>
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 grid grid-cols-3 gap-2">
                    <Link href={href(user ? "/account" : "/account/login")} onClick={close} className="flex flex-col items-center gap-1.5 rounded-[6px] border border-line py-3 text-xs">
                      <User className="h-5 w-5" strokeWidth={1.5} />
                      {d.nav.account}
                    </Link>
                    <Link href={href("/wishlist")} onClick={close} className="flex flex-col items-center gap-1.5 rounded-[6px] border border-line py-3 text-xs">
                      <Heart className="h-5 w-5" strokeWidth={1.5} />
                      {d.nav.wishlist}
                    </Link>
                    <Link href={href("/compare")} onClick={close} className="flex flex-col items-center gap-1.5 rounded-[6px] border border-line py-3 text-xs">
                      <Scale className="h-5 w-5" strokeWidth={1.5} />
                      {d.nav.compare}
                    </Link>
                  </div>
                </div>
                <div className="border-t border-line px-5 py-4">
                  <p className="t-label mb-2 text-ink-mute">{d.common.language}</p>
                  <div className="flex gap-1.5">
                    {locales.map((l) => (
                      <a
                        key={l}
                        href={toHref(l)}
                        hrefLang={l}
                        onClick={() => setLocaleCookie(l)}
                        title={localeNames[l]}
                        aria-current={l === locale ? "true" : undefined}
                        className={cn("flex h-9 flex-1 items-center justify-center rounded-full border font-mono text-[0.6875rem] uppercase tracking-wider", l === locale ? "border-ink bg-ink text-chalk" : "border-line-strong")}
                      >
                        {l}
                      </a>
                    ))}
                  </div>
                </div>
              </motion.nav>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
