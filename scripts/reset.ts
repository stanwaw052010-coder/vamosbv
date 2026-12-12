/** Deletes the database file and re-creates it. Pass --empty for a clean store without demo data. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

for (const f of [".env.local", ".env"]) if (fs.existsSync(f)) process.loadEnvFile(f);
const file = path.resolve(process.env.DATABASE_PATH || "./data/store.db");
for (const suffix of ["", "-wal", "-shm"]) if (fs.existsSync(file + suffix)) fs.rmSync(file + suffix);
console.log(`✓ Removed ${file}`);
execFileSync("npx", ["tsx", "scripts/seed.ts", ...process.argv.slice(2)], { stdio: "inherit" });
