import "server-only";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { seedDatabase } from "./seed";
import { databaseFile, ephemeralStorage } from "@/lib/storage";

export type DB = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB; __sqlite?: Database.Database };

function create(): DB {
  const file = databaseFile;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fresh = !fs.existsSync(file);
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  // Apply pending migrations on first connection (idempotent).
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  // Serverless preview: every new instance starts from an empty /tmp, so give it the demo store.
  if (ephemeralStorage && fresh) {
    try {
      seedDatabase(db, { demo: true });
    } catch (e) {
      console.error(`[db] Seeding the preview database failed: ${(e as Error).message}`);
    }
    console.warn(`[db] Ephemeral storage: created a demo database at ${file}. Data does not persist on this host.`);
  }
  globalForDb.__sqlite = sqlite;
  return db;
}

export const db: DB = globalForDb.__db ?? (globalForDb.__db = create());
export { schema };
