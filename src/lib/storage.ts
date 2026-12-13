import path from "node:path";

/**
 * Where the store keeps its data: the database and uploaded images.
 *
 * - Database: a hosted libSQL database (Turso) when `TURSO_DATABASE_URL` is set, otherwise a local
 *   SQLite file (`DATABASE_PATH`, default ./data/store.db).
 * - Uploaded images: Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, otherwise files on disk
 *   (`UPLOADS_DIR`, default ./storage/uploads).
 *
 * Serverless hosts such as Vercel have a read-only filesystem: only /tmp is writable, it is private to
 * one server instance and wiped when that instance stops. There, a missing hosted database or Blob
 * store makes that part self-resetting (a preview): each instance starts from the demo catalogue and
 * nothing persists. With both connected, the store keeps its data.
 */
const serverless = !!process.env.VERCEL;

/** Hosted libSQL / Turso database URL (libsql://…), if one is configured. */
export const databaseUrl = process.env.TURSO_DATABASE_URL?.trim() ?? "";
export const remoteDatabase = !!databaseUrl;

/** The database is lost when the server instance stops (serverless host without a hosted database). */
export const ephemeralStorage = serverless && !remoteDatabase;

/** Uploaded images go to Vercel Blob. */
export const blobStorage = !!process.env.BLOB_READ_WRITE_TOKEN;
/** Uploaded images are lost when the server instance stops (serverless host without Blob). */
export const ephemeralUploads = serverless && !blobStorage;
/** A Blob store is connected to the project, but without the read-write token the store uses. */
export const blobStoreWithoutToken = !blobStorage && !!process.env.BLOB_STORE_ID;

// Runtime configuration, not build inputs: keep these paths out of output file tracing.
export const databaseFile = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  process.env.DATABASE_PATH || (serverless ? "/tmp/vamos/store.db" : "./data/store.db"),
);

export const uploadsRoot = process.env.UPLOADS_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOADS_DIR)
  : serverless
    ? "/tmp/vamos/uploads"
    : path.join(process.cwd(), "storage", "uploads");
