import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "../src/lib/db/schema";

for (const f of [".env.local", ".env"]) {
  if (fs.existsSync(f)) process.loadEnvFile(f);
}

/**
 * Opens the store database and applies pending migrations: the hosted database when
 * TURSO_DATABASE_URL is set, otherwise the local SQLite file (DATABASE_PATH, default ./data/store.db).
 */
export async function connect() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  let client;
  let where: string;
  if (url) {
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined });
    where = url.replace(/\?.*$/, "");
  } else {
    const file = path.resolve(process.env.DATABASE_PATH || "./data/store.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    client = createClient({ url: `file:${file}`, timeout: 5000 });
    await client.execute("PRAGMA journal_mode = WAL");
    where = file;
  }
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.resolve("drizzle") });
  return { db, client, where, hosted: !!url };
}
export { schema };
