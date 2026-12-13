/**
 * Seeds settings, the first admin account and (unless --empty) the demo catalog.
 *   npm run db:seed            → demo catalog + settings + admin
 *   npm run db:seed -- --empty → settings + admin only (production start)
 */
import { connect } from "./db";
import { seedDatabase } from "../src/lib/db/seed";

const { db } = connect();
try {
  seedDatabase(db, { demo: !process.argv.includes("--empty"), log: console.log });
} catch (e) {
  console.error(`✗ ${(e as Error).message}`);
  process.exit(1);
}
