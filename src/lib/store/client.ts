"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useEffect, useState } from "react";

/**
 * Client-side shopping state. The bag is persisted in localStorage (survives refreshes) and is
 * always re-validated against the server (prices, stock) before display totals and at checkout.
 */
export type CartLine = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  image: string;
  optionLabel: string | null;
  optionName: string | null;
  price: number;
  compareAtPrice: number | null;
  qty: number;
  maxStock: number;
};

type CartState = {
  lines: CartLine[];
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  replace: (oldVariantId: number, line: Omit<CartLine, "qty">) => void;
  patch: (variantId: number, patch: Partial<CartLine>) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, qty = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.variantId === line.variantId);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.variantId === line.variantId ? { ...l, ...line, qty: Math.min(l.qty + qty, Math.max(1, line.maxStock)) } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, qty: Math.min(qty, Math.max(1, line.maxStock)) }] };
        }),
      setQty: (variantId, qty) =>
        set((s) => ({
          lines: s.lines
            .map((l) => (l.variantId === variantId ? { ...l, qty: Math.max(0, Math.min(qty, Math.max(1, l.maxStock), 99)) } : l))
            .filter((l) => l.qty > 0),
        })),
      remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
      replace: (oldVariantId, line) =>
        set((s) => {
          const old = s.lines.find((l) => l.variantId === oldVariantId);
          if (!old) return s;
          const others = s.lines.filter((l) => l.variantId !== oldVariantId && l.variantId !== line.variantId);
          const merged = s.lines.find((l) => l.variantId === line.variantId);
          const qty = Math.min((merged?.qty ?? 0) + old.qty, Math.max(1, line.maxStock));
          const idx = s.lines.findIndex((l) => l.variantId === oldVariantId);
          const next = [...others];
          next.splice(Math.min(idx, next.length), 0, { ...line, qty });
          return { lines: next };
        }),
      patch: (variantId, patch) => set((s) => ({ lines: s.lines.map((l) => (l.variantId === variantId ? { ...l, ...patch } : l)) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "vamos.cart.v1", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);

type IdListState = { ids: number[]; toggle: (id: number) => boolean; set: (ids: number[]) => void; remove: (id: number) => void; clear: () => void };

function idList(name: string, max: number) {
  return create<IdListState>()(
    persist(
      (set, get) => ({
        ids: [],
        toggle: (id) => {
          const has = get().ids.includes(id);
          if (!has && get().ids.length >= max) return false;
          set({ ids: has ? get().ids.filter((x) => x !== id) : [...get().ids, id] });
          return true;
        },
        set: (ids) => set({ ids: [...new Set(ids)].slice(0, max) }),
        remove: (id) => set({ ids: get().ids.filter((x) => x !== id) }),
        clear: () => set({ ids: [] }),
      }),
      { name, storage: createJSONStorage(() => localStorage), skipHydration: true },
    ),
  );
}

export const useWishlist = idList("vamos.wishlist.v1", 200);
export const useCompare = idList("vamos.compare.v1", 4);

type RecentState = { ids: number[]; push: (id: number) => void };
export const useRecent = create<RecentState>()(
  persist(
    (set, get) => ({
      ids: [],
      push: (id) => set({ ids: [id, ...get().ids.filter((x) => x !== id)].slice(0, 12) }),
    }),
    { name: "vamos.recent.v1", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);

// ─── UI state ───────────────────────────────────────────────────────────────
export type Toast = { id: number; message: string; tone?: "default" | "success" | "error"; action?: { label: string; href?: string; onClick?: () => void }; image?: string };
type UIState = {
  cartOpen: boolean;
  searchOpen: boolean;
  menuOpen: boolean;
  /** Quick restring booking dialog (mounted in the layout when stringing is on). */
  quickBookOpen: boolean;
  toasts: Toast[];
  setCartOpen: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
  setQuickBookOpen: (v: boolean) => void;
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
};
let toastId = 0;
export const useUI = create<UIState>()((set, get) => ({
  cartOpen: false,
  searchOpen: false,
  menuOpen: false,
  quickBookOpen: false,
  toasts: [],
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setQuickBookOpen: (quickBookOpen) => set({ quickBookOpen }),
  toast: (t) => {
    const id = ++toastId;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), 3800);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/** True after persisted stores have been rehydrated on the client. */
export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const check = () => useCart.persist.hasHydrated();
    if (check()) setOk(true);
    const unsub = useCart.persist.onFinishHydration(() => setOk(true));
    return unsub;
  }, []);
  return ok;
}

export function rehydrateStores() {
  void useCart.persist.rehydrate();
  void useWishlist.persist.rehydrate();
  void useCompare.persist.rehydrate();
  void useRecent.persist.rehydrate();
}
