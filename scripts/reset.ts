/** Deletes the local database file and re-creates it. Pass --empty for a clean store without demo data. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

for (const f of [".env.local", ".env"]) if (fs.existsSync(f)) process.loadEnvFile(f);
if (process.env.TURSO_DATABASE_URL?.trim()) {
  console.error("✗ TURSO_DATABASE_URL is set: this script only resets the local database file. Reset a hosted database in the Turso dashboard (or create a new one), then run the build or `npm run db:seed`.");
  process.exit(1);
}
const file = path.resolve(process.env.DATABASE_PATH || "./data/store.db");
for (const suffix of ["", "-wal", "-shm"]) if (fs.existsSync(file + suffix)) fs.rmSync(file + suffix);
console.log(`✓ Removed ${file}`);
execFileSync("npx", ["tsx", "scripts/seed.ts", ...process.argv.slice(2)], { stdio: "inherit" });
