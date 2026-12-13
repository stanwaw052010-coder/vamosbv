import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { defaultSettings, type Settings } from "./settings-schema";

export const getSettings = cache((): Settings => {
  const rows = db.select().from(s.settings).all();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const store = { ...defaultSettings.store, ...((map.get("store") as object) ?? {}) } as Settings["store"];
  // Databases created before the store gave its address saved the email as empty.
  if (!store.email.trim()) store.email = defaultSettings.store.email;
  return {
    store,
    shipping: { ...defaultSettings.shipping, ...((map.get("shipping") as object) ?? {}) },
    policies: { ...defaultSettings.policies, ...((map.get("policies") as object) ?? {}) },
    stringing: { ...defaultSettings.stringing, ...((map.get("stringing") as object) ?? {}) },
  } as Settings;
});

export function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  db.insert(s.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: s.settings.key, set: { value, updatedAt: sql`(unixepoch())` } })
    .run();
}

export function getSettingRaw(key: string) {
  return db.select().from(s.settings).where(eq(s.settings.key, key)).get()?.value;
}
