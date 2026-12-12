"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import { MotionConfig } from "motion/react";
import { I18nProvider } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { rehydrateStores, useWishlist } from "@/lib/store/client";

export type ClientUser = { id: number; name: string; email: string; role: string } | null;
const SessionContext = createContext<ClientUser>(null);
export const useSession = () => useContext(SessionContext);

export function Providers({ locale, dictionary, user, children }: { locale: Locale; dictionary: Dictionary; user: ClientUser; children: React.ReactNode }) {
  const synced = useRef<number | null>(null);
  useEffect(() => {
    rehydrateStores();
  }, []);

  // Merge the local wishlist into the account once per sign-in, then mirror the server list.
  useEffect(() => {
    if (!user || synced.current === user.id) return;
    synced.current = user.id;
    const run = async () => {
      await useWishlist.persist.rehydrate();
      const res = await fetch("/api/wishlist", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: useWishlist.getState().ids }) });
      if (res.ok) useWishlist.getState().set((await res.json()).ids);
    };
    void run();
  }, [user]);

  return (
    <I18nProvider locale={locale} dictionary={dictionary}>
      <SessionContext.Provider value={user}>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </SessionContext.Provider>
    </I18nProvider>
  );
}
