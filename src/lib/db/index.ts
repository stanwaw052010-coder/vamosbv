import "server-only";
import { createClient, type Client } from "@libsql/client";
import type { BatchItem } from "drizzle-orm/batch";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { seedDatabase } from "./seed";
import { databaseFile, databaseUrl, ephemeralStorage, remoteDatabase } from "@/lib/storage";

export type DB = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB };

/** Client methods that reach the database: each waits until the database is ready (migrated, seeded). */
const GATED = new Set<PropertyKey>(["execute", "batch", "transaction", "executeMultiple", "migrate"]);

function gate(client: Client, ready: Promise<void>): Client {
  return new Proxy(client, {
    get(target, prop) {
      const value = Reflect.get(target, prop);
      if (typeof value !== "function") return value;
      if (!GATED.has(prop)) return value.bind(target);
      return async (...args: unknown[]) => {
        await ready;
        return (value as (...a: unknown[]) => unknown).apply(target, args);
      };
    },
  });
}

/**
 * Local SQLite file: apply pending migrations on first use; on a serverless host without a hosted
 * database, also fill a new file with the demo store (a self-resetting preview).
 * A hosted database is migrated and seeded by `scripts/prepare-db.ts` during the build instead, so
 * server instances starting at the same time never race to change its schema.
 */
async function prepareLocal(client: Client, fresh: boolean) {
  await client.execute("PRAGMA journal_mode = WAL");
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  if (ephemeralStorage && fresh) {
    try {
      await seedDatabase(db, { demo: true });
    } catch (e) {
      console.error(`[db] Seeding the preview database failed: ${(e as Error).message}`);
    }
    console.warn(`[db] Ephemeral storage: created a demo database at ${databaseFile}. Data does not persist on this host.`);
  }
}

function create(): DB {
  if (remoteDatabase) {
    const client = createClient({ url: databaseUrl, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined });
    return drizzle(client, { schema });
  }
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
  const fresh = !fs.existsSync(databaseFile);
  // Wait up to 5 s for a lock instead of failing when two requests write at the same time.
  const client = createClient({ url: `file:${databaseFile}`, timeout: 5000 });
  const ready = prepareLocal(client, fresh);
  ready.catch((e) => console.error(`[db] Preparing ${databaseFile} failed: ${(e as Error).message}`));
  return drizzle(gate(client, ready), { schema });
}

export const db: DB = globalForDb.__db ?? (globalForDb.__db = create());
export { schema };

export type Statement = BatchItem<"sqlite">;

/** Runs the statements in one round trip and one transaction (no-op for an empty list). */
export async function batch(statements: Statement[]) {
  if (statements.length) await db.batch(statements as [Statement, ...Statement[]]);
}
