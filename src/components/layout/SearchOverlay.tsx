"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useUI } from "@/lib/store/client";
import { Price } from "@/components/ui/Price";
import { ProductImage } from "@/components/product/ProductImage";

type Result = {
  total: number;
  categories: { name: string; path: string }[];
  products: { id: number; slug: string; name: string; brand: string; category: string; price: number; compareAtPrice: number | null; priceVaries: boolean; image: string | null; inStock: boolean }[];
};

export function SearchOverlay() {
  const { d, fmt, href, locale } = useI18n();
  const router = useRouter();
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearchOpen);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" opens search from anywhere except form fields.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setRes(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?locale=${locale}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (r.ok) setRes(await r.json());
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, locale]);

  const close = () => setOpen(false);
  const submit = (term: string) => {
    if (!term.trim()) return;
    close();
    router.push(href(`/shop?q=${encodeURIComponent(term.trim())}`));
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ(""); }}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-court-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                inputRef.current?.focus();
              }}
            >
              <motion.div
                className="fixed inset-x-0 top-0 z-[61] max-h-[92dvh] overflow-y-auto bg-chalk shadow-[0_40px_80px_-40px_rgb(18_36_26/0.6)] focus:outline-none"
                initial={{ y: "-100%" }}
                animate={{ y: 0 }}
                exit={{ y: "-100%" }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <Dialog.Title className="sr-only">{d.search.label}</Dialog.Title>
                <div className="container-x">
                  <form
                    role="search"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submit(q);
                    }}
                    className="flex items-center gap-4 border-b border-line-strong py-6 sm:py-8"
                  >
                    <Search className="h-6 w-6 shrink-0 text-ink-mute" strokeWidth={1.5} />
                    <input
                      ref={inputRef}
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder={d.search.placeholder}
                      aria-label={d.search.label}
                      type="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      className="min-w-0 flex-1 bg-transparent text-2xl font-light tracking-[-0.02em] placeholder:text-ink-mute/70 focus:outline-none sm:text-4xl [&::-webkit-search-cancel-button]:hidden"
                    />
                    {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-court-200 border-t-court-600" aria-hidden />}
                    <Dialog.Close className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-sand" aria-label={d.common.close}>
                      <X className="h-5 w-5" strokeWidth={1.6} />
                    </Dialog.Close>
                  </form>

                  <div className="py-8 sm:py-10" aria-live="polite">
                    {!res ? (
                      <div>
                        <p className="t-eyebrow text-ink-mute">{d.search.popular}</p>
                        <ul className="mt-4 flex flex-wrap gap-2">
                          {d.search.popularTerms.map((t, i) => (
                            <motion.li key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.04 }}>
                              <button type="button" onClick={() => setQ(t)} className="rounded-full border border-line-strong px-4 py-2 text-sm transition-colors hover:border-ink hover:bg-paper">
                                {t}
                              </button>
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    ) : res.total === 0 && res.categories.length === 0 ? (
                      <p className="text-ink-soft">{fmt(d.search.noResults, { q: q.trim() })}</p>
                    ) : (
                      <div className="grid gap-10 lg:grid-cols-[1fr_3fr]">
                        <div>
                          {res.categories.length > 0 && (
                            <>
                              <p className="t-eyebrow text-ink-mute">{d.search.categories}</p>
                              <ul className="mt-3 space-y-1">
                                {res.categories.map((c) => (
                                  <li key={c.path}>
                                    <Link href={href(c.path)} onClick={close} className="group flex items-center justify-between rounded-[4px] py-1.5 text-[0.9375rem] hover:text-court-600">
                                      {c.name}
                                      <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                          {res.total > 0 && (
                            <button type="button" onClick={() => submit(q)} className="mt-6 inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline">
                              {d.search.seeAll} ({res.total}) <CornerDownLeft className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div>
                          <p className="t-eyebrow text-ink-mute">{d.search.products}</p>
                          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
                            {res.products.map((p, i) => (
                              <motion.li key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035, duration: 0.4 }}>
                                <Link href={href(`/product/${p.slug}`)} onClick={close} className="group block">
                                  <span className="relative block aspect-[4/5] overflow-hidden rounded-[4px] bg-sand">
                                    {p.image && <ProductImage src={p.image} alt={p.name} sizes="200px" className="transition-transform duration-700 group-hover:scale-105" />}
                                  </span>
                                  <span className="t-label mt-2.5 block text-ink-mute">{p.brand}</span>
                                  <span className="mt-0.5 block truncate text-sm font-medium">{p.name}</span>
                                  <Price price={p.price} compareAt={p.compareAtPrice} from={p.priceVaries} size="sm" className="mt-0.5" />
                                </Link>
                              </motion.li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
