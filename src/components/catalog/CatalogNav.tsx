"use client";
import { createContext, useCallback, useContext, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Nav = {
  pending: boolean;
  params: URLSearchParams;
  /** Apply changes to the query string; null/"" removes a key. Resets pagination unless `p` is set. */
  update: (changes: Record<string, string | null>) => void;
  clear: () => void;
};
const Ctx = createContext<Nav | null>(null);

export function CatalogNavProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, start] = useTransition();
  const params = new URLSearchParams(search?.toString());

  const go = useCallback(
    (next: URLSearchParams) => {
      const qs = next.toString();
      start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [router, pathname],
  );

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(search?.toString());
      for (const [k, v] of Object.entries(changes)) {
        if (v == null || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (!("p" in changes)) next.delete("p");
      go(next);
    },
    [search, go],
  );

  const clear = useCallback(() => {
    const next = new URLSearchParams();
    const q = search?.get("q");
    if (q) next.set("q", q);
    const sort = search?.get("sort");
    if (sort) next.set("sort", sort);
    go(next);
  }, [search, go]);

  return <Ctx.Provider value={{ pending, params, update, clear }}>{children}</Ctx.Provider>;
}

export function useCatalogNav() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCatalogNav outside CatalogNavProvider");
  return v;
}

/** Dims the results while a filter navigation is in flight. */
export function PendingArea({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useCatalogNav();
  return (
    <div className={className} data-pending={pending || undefined} aria-busy={pending} style={{ transition: "opacity .3s", opacity: pending ? 0.45 : 1 }}>
      {children}
    </div>
  );
}
