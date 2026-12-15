"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/store/client";

/** Empties the bag once an order is paid, or taken to be paid later (only once per order). */
export function ClearCart({ orderNumber }: { orderNumber: string }) {
  useEffect(() => {
    const key = `vamos.cleared.${orderNumber}`;
    if (sessionStorage.getItem(key)) return;
    const run = () => {
      useCart.getState().clear();
      sessionStorage.setItem(key, "1");
    };
    if (useCart.persist.hasHydrated()) run();
    else return useCart.persist.onFinishHydration(run);
  }, [orderNumber]);
  return null;
}
