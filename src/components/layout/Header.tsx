"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "motion/react";
import { Search, User, Heart, ShoppingBag, Menu, ArrowUpRight } from "lucide-react";
import type { CategoryNode } from "@/lib/catalog/types";
import { useI18n } from "@/lib/i18n/client";
import { useCart, useUI, useWishlist, useHydrated } from "@/lib/store/client";
import { Logo } from "@/components/brand/Logo";
import { Garland } from "@/components/festive/Garland";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useSession } from "./Providers";
import { cn } from "@/lib/cn";

const PRIMARY = ["rackets", "strings-grips", "shoes", "accessories", "apparel"];

export function Header({ categories, nav, demoBar, festive = false }: { categories: CategoryNode[]; nav: { sale: boolean; journal: boolean }; demoBar: string | null; festive?: boolean }) {
  const { d, href, locale } = useI18n();
  const pathname = usePathname();
  const overlayRoute = pathname === `/${locale}`;
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { scrollY } = useScroll();
  const hydrated = useHydrated();
  const count = useCart((s) => s.lines.reduce((a, l) => a + l.qty, 0));
  const wishCount = useWishlist((s) => s.ids.length);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const setSearchOpen = useUI((s) => s.setSearchOpen);
  const setMenuOpen = useUI((s) => s.setMenuOpen);
  const user = useSession();

  // Scroll events come every frame: touch React state only when "scrolled" or "hidden" actually flips.
  const flags = useRef({ scrolled: false, hidden: false });
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    const nextScrolled = y > 24;
    const nextHidden = y > 320 && y > prev && !megaOpen;
    if (nextScrolled !== flags.current.scrolled) setScrolled((flags.current.scrolled = nextScrolled));
    if (nextHidden !== flags.current.hidden) setHidden((flags.current.hidden = nextHidden));
  });
  useEffect(() => setMegaOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMegaOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const transparent = overlayRoute && !scrolled && !megaOpen;
  const tone = transparent ? "light" : "dark";
  const openMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMegaOpen(true);
  };
  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setMegaOpen(false), 160);
  };
  const primary = (PRIMARY.map((slug) => categories.find((c) => c.slug === slug)).filter(Boolean) as CategoryNode[]).slice(0, 3);
  const iconBtn = cn(
    "relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors",
    transparent ? "hover:bg-chalk/10" : "hover:bg-ink/[0.05]",
  );

  return (
    <>
      {demoBar && (
        <div className="relative z-50 bg-court-950 text-chalk/80">
          <p className="container-x flex h-8 items-center justify-center gap-2 text-center text-[0.6875rem] tracking-wide">
            <span className="h-1.5 w-1.5 rounded-full bg-optic" aria-hidden />
            {demoBar}
          </p>
        </div>
      )}
      <motion.header
        className={cn("sticky top-0 z-40", overlayRoute && "-mb-[calc(var(--header-h)+1px)]")}
        // -150%, not -100%: the New Year garland hangs below the header and must leave the screen too.
        animate={{ y: hidden ? "-150%" : "0%" }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        onMouseLeave={scheduleClose}
      >
        <div
          className={cn(
            "relative transition-[background-color,border-color,box-shadow] duration-500",
            transparent ? "border-b border-transparent bg-transparent text-chalk on-dark" : "border-b border-line bg-chalk/[0.94] text-ink lg:bg-chalk/88 lg:backdrop-blur-md",
          )}
        >
          <div className="container-x flex h-[var(--header-h)] items-center gap-4">
            <button type="button" className={cn(iconBtn, "-ml-2 lg:hidden")} onClick={() => setMenuOpen(true)} aria-label={d.nav.menu}>
              <Menu className="h-5 w-5" strokeWidth={1.6} />
            </button>
            <Link href={href("/")} className="shrink-0 text-[1.2rem] sm:text-[1.45rem] lg:text-[1.3rem] xl:text-[1.45rem] max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" aria-label="Vamos — home">
              <Logo tone={tone} hat={festive} />
            </Link>

            <nav aria-label="Main" className="ml-3 hidden h-full items-center lg:flex xl:ml-8 xl:gap-1">
              <button
                type="button"
                aria-expanded={megaOpen}
                aria-controls="mega-menu"
                onMouseEnter={openMega}
                onClick={() => setMegaOpen((v) => !v)}
                className="relative flex h-full items-center px-2 text-[0.875rem] xl:px-3 font-medium"
              >
                {d.nav.shop}
                <span className={cn("absolute inset-x-2 bottom-[18px] xl:inset-x-3 h-px origin-left bg-current transition-transform duration-500", megaOpen ? "scale-x-100" : "scale-x-0")} />
              </button>
              {primary.map((c) => (
                <Link key={c.slug} href={href(`/shop/${c.slug}`)} onMouseEnter={scheduleClose} className="group relative flex h-full items-center px-2 text-[0.875rem] xl:px-3">
                  {c.name}
                  <span
                    className={cn(
                      "absolute inset-x-2 bottom-[18px] xl:inset-x-3 h-px origin-left scale-x-0 bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100",
                      pathname.includes(`/shop/${c.slug}`) && "scale-x-100",
                    )}
                  />
                </Link>
              ))}
              <Link href={href("/stringing")} onMouseEnter={scheduleClose} className="group relative flex h-full items-center gap-1.5 px-2 text-[0.875rem] xl:px-3">
                <span className="h-1.5 w-1.5 rounded-full bg-optic" aria-hidden />
                {d.nav.stringing}
                <span className={cn("absolute inset-x-2 bottom-[18px] xl:inset-x-3 h-px origin-left scale-x-0 bg-current transition-transform duration-500 group-hover:scale-x-100", pathname.includes("/stringing") && "scale-x-100")} />
              </Link>
              {nav.sale && (
                <Link href={href("/sale")} onMouseEnter={scheduleClose} className="group relative flex h-full items-center gap-1.5 px-2 text-[0.875rem] xl:px-3">
                  <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden />
                  {d.nav.sale}
                  <span className="absolute inset-x-2 bottom-[18px] xl:inset-x-3 h-px origin-left scale-x-0 bg-current transition-transform duration-500 group-hover:scale-x-100" />
                </Link>
              )}
              {nav.journal && (
                <Link href={href("/journal")} onMouseEnter={scheduleClose} className="group relative hidden h-full items-center px-2 text-[0.875rem] xl:flex xl:px-3">
                  {d.nav.journal}
                  <span className="absolute inset-x-2 bottom-[18px] xl:inset-x-3 h-px origin-left scale-x-0 bg-current transition-transform duration-500 group-hover:scale-x-100" />
                </Link>
              )}
            </nav>

            <div className="ml-auto flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className={cn(iconBtn, "xl:w-auto xl:gap-2 xl:px-3.5")}
                aria-label={d.nav.search}
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
                <span className="hidden text-[0.8125rem] xl:inline">{d.nav.search}</span>
                <kbd className={cn("ml-1 hidden rounded border px-1.5 font-mono text-[0.625rem] xl:inline", transparent ? "border-chalk/25 text-chalk/60" : "border-line-strong text-ink-mute")}>/</kbd>
              </button>
              <div className="hidden md:block">
                <LanguageSwitcher tone={tone} />
              </div>
              <Link href={href(user ? "/account" : "/account/login")} className={cn(iconBtn, "hidden sm:inline-flex")} aria-label={d.nav.account}>
                <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
                {user && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-optic" />}
              </Link>
              <Link href={href("/wishlist")} className={cn(iconBtn, "hidden sm:inline-flex")} aria-label={`${d.nav.wishlist}${hydrated && wishCount ? ` (${wishCount})` : ""}`}>
                <Heart className="h-[18px] w-[18px]" strokeWidth={1.6} />
                {hydrated && wishCount > 0 && <CountDot n={wishCount} transparent={transparent} />}
              </Link>
              <button type="button" onClick={() => setCartOpen(true)} className={cn(iconBtn, "-mr-2")} aria-label={`${d.nav.cart}${hydrated && count ? ` (${count})` : ""}`}>
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
                <AnimatePresence>{hydrated && count > 0 && <CountDot key={count} n={count} transparent={transparent} accent />}</AnimatePresence>
              </button>
            </div>
          </div>

          {festive && <Garland tone={tone} />}

          <AnimatePresence>
            {megaOpen && (
              <motion.div
                id="mega-menu"
                key="mega"
                onMouseEnter={openMega}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-0 top-full hidden border-b border-line bg-chalk text-ink shadow-[0_30px_60px_-30px_rgb(22_41_31/0.35)] lg:block"
              >
                <div className="container-x grid grid-cols-12 gap-8 py-10">
                  <div className="col-span-9 grid grid-cols-3 gap-x-8 gap-y-8">
                    {categories.map((c, i) => (
                      <motion.div key={c.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                        <Link href={href(`/shop/${c.slug}`)} className="group flex items-baseline gap-2 text-[0.95rem] font-medium">
                          <span className="font-mono text-[0.625rem] text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
                          <span className="link-underline">{c.name}</span>
                        </Link>
                        {c.children.length > 1 && (
                          <ul className="mt-2.5 space-y-1.5 pl-6">
                            {c.children.map((s) => (
                              <li key={s.slug}>
                                <Link href={href(`/shop/${c.slug}/${s.slug}`)} className="text-sm text-ink-soft transition-colors hover:text-ink">
                                  {s.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </motion.div>
                    ))}
                  </div>
                  <div className="col-span-3 flex flex-col gap-3">
                    <Link href={href("/shop?sort=newest")} className="group relative block aspect-[4/3] overflow-hidden rounded-[6px] bg-court-900 text-chalk">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/home/rackets-head-extreme.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_32%] transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
                      <span className="absolute inset-x-4 bottom-4 flex items-end justify-between">
                        <span>
                          <span className="t-eyebrow block text-optic">{d.nav.featured}</span>
                          <span className="mt-1 block text-lg font-medium">{d.nav.newArrivals}</span>
                        </span>
                        <ArrowUpRight className="h-5 w-5 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
                      </span>
                    </Link>
                    <Link href={href("/shop")} className="flex items-center justify-between rounded-[6px] border border-line px-4 py-3 text-sm transition-colors hover:border-ink">
                      {d.nav.allProducts}
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.header>
    </>
  );
}

function CountDot({ n, transparent, accent }: { n: number; transparent: boolean; accent?: boolean }) {
  return (
    <motion.span
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.4, opacity: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 24 }}
      className={cn(
        "absolute right-0.5 top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[0.625rem] font-semibold tabular",
        accent ? "bg-optic text-court-950" : transparent ? "bg-chalk text-court-950" : "bg-court-900 text-chalk",
      )}
    >
      {n > 99 ? "99+" : n}
    </motion.span>
  );
}
