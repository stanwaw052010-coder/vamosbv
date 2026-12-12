"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Globe } from "lucide-react";
import { locales, localeNames, type Locale } from "@/lib/i18n/config";
import { switchLocalePath } from "@/lib/i18n/paths";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

export function setLocaleCookie(l: Locale) {
  document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
}

export function useLocaleHref() {
  const pathname = usePathname();
  const search = useSearchParams();
  return (l: Locale) => {
    const qs = search?.toString();
    return switchLocalePath(pathname, l) + (qs ? `?${qs}` : "");
  };
}

export function LanguageSwitcher({ tone = "dark", align = "right", up = false }: { tone?: "dark" | "light"; align?: "left" | "right"; up?: boolean }) {
  const { locale, d } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toHref = useLocaleHref();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${d.common.language}: ${localeNames[locale]}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 font-mono xl:px-3 text-[0.6875rem] uppercase tracking-[0.14em] transition-colors",
          tone === "light" ? "hover:bg-chalk/10" : "hover:bg-ink/[0.05]",
        )}
      >
        <Globe className="h-[15px] w-[15px]" strokeWidth={1.6} />
        {locale}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: up ? 4 : -4, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "absolute z-50 min-w-44 overflow-hidden rounded-[6px] border border-line bg-paper p-1.5 text-ink shadow-[0_20px_50px_-20px_rgb(22_41_31/0.4)]",
              align === "right" ? "right-0" : "left-0",
              up ? "bottom-full mb-2" : "top-full mt-2",
            )}
          >
            {locales.map((l) => (
              <li key={l}>
                {/* Full navigation so server components re-render in the new language. */}
                <a
                  href={toHref(l)}
                  hrefLang={l}
                  lang={l}
                  onClick={() => setLocaleCookie(l)}
                  aria-current={l === locale ? "true" : undefined}
                  className={cn("flex items-center justify-between gap-6 rounded-[4px] px-3 py-2 text-sm transition-colors hover:bg-sand/70", l === locale && "font-medium")}
                >
                  <span className="flex items-center gap-3">
                    <span className="w-5 font-mono text-[0.625rem] uppercase text-ink-mute">{l}</span>
                    {localeNames[l]}
                  </span>
                  {l === locale && <Check className="h-3.5 w-3.5 text-court-600" />}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
