import "server-only";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export type DB = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB; __sqlite?: Database.Database };

function create(): DB {
  // The database location is runtime configuration, not a build input: keep it out of output tracing.
  const file = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATABASE_PATH || "./data/store.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  // Apply pending migrations on first connection (idempotent).
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  globalForDb.__sqlite = sqlite;
  return db;
}

export const db: DB = globalForDb.__db ?? (globalForDb.__db = create());
export { schema };
