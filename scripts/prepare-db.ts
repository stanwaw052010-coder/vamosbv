/**
 * Runs before `next build` (see package.json "build"). With a hosted database (TURSO_DATABASE_URL),
 * applies pending migrations and seeds what is missing: settings, the first admin (ADMIN_EMAIL /
 * ADMIN_PASSWORD), the store's own products and, in demo mode, the demo catalogue on an empty store.
 * Doing this once per deployment means server instances never race to change the schema.
 * Without a hosted database there is nothing to do: the local file is migrated on first use.
 */
import { connect } from "./db";
import { seedDatabase } from "../src/lib/db/seed";

async function main() {
  if (!process.env.TURSO_DATABASE_URL?.trim()) {
    console.log("• prepare-db: no TURSO_DATABASE_URL, nothing to prepare.");
    return;
  }
  const started = Date.now();
  const { db, client, where } = await connect();
  try {
    console.log(`✓ Hosted database migrated: ${where}`);
    await seedDatabase(db, { demo: process.env.NEXT_PUBLIC_DEMO_MODE !== "false", hosted: true, log: console.log });
    console.log(`✓ prepare-db done in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  } finally {
    client.close();
  }
}

main().catch((e) => {
  console.error(`✗ prepare-db: ${(e as Error).message}`);
  process.exit(1);
});
