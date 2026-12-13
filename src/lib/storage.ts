import path from "node:path";

/**
 * Where the store keeps its files: the SQLite database and uploaded images.
 *
 * Serverless hosts such as Vercel have a read-only filesystem. Only /tmp is writable there, it is
 * private to one server instance and it is wiped when that instance stops. On such hosts the store
 * runs as a self-resetting preview: each instance starts from the demo catalogue and nothing
 * persists. A live store needs a server with a persistent disk (see README → Deployment).
 */
export const ephemeralStorage = !!process.env.VERCEL;

// Runtime configuration, not build inputs: keep these paths out of output file tracing.
export const databaseFile = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  process.env.DATABASE_PATH || (ephemeralStorage ? "/tmp/vamos/store.db" : "./data/store.db"),
);

export const uploadsRoot = process.env.UPLOADS_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOADS_DIR)
  : ephemeralStorage
    ? "/tmp/vamos/uploads"
    : path.join(process.cwd(), "storage", "uploads");
