import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { del, put } from "@vercel/blob";
import { blobStorage, uploadsRoot as ROOT } from "@/lib/storage";

const MAX_BYTES = 15 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "tiff", "gif"]);

/**
 * Validates an uploaded image by decoding it (not by its extension), strips metadata,
 * auto-rotates, limits it to 2000 px and stores it as WebP: in Vercel Blob when it is connected
 * (BLOB_READ_WRITE_TOKEN), otherwise under storage/uploads.
 * With `whiteCanvas`, transparency is flattened to white and the image is centred on a
 * white 4:5 canvas — matching the store's product photography.
 */
export async function saveImageUpload(file: File, dir: string, opts: { whiteCanvas?: boolean } = {}): Promise<{ url: string } | { error: string }> {
  if (file.size > MAX_BYTES) return { error: "file is larger than 15 MB" };
  const buf = Buffer.from(await file.arrayBuffer());
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    return { error: "not a readable image" };
  }
  if (!meta.format || !FORMATS.has(meta.format)) return { error: "unsupported format (use JPG, PNG, WebP or AVIF)" };
  let img = sharp(buf, { failOn: "error" }).rotate();
  if (opts.whiteCanvas) {
    img = img.flatten({ background: "#ffffff" }).resize(1440, 1800, { fit: "contain", background: "#ffffff" }).extend({ top: 100, bottom: 100, left: 80, right: 80, background: "#ffffff" });
  } else {
    img = img.resize(2000, 2000, { fit: "inside", withoutEnlargement: true });
  }
  const name = `${randomBytes(9).toString("base64url")}.webp`;
  const safeDir = dir.replace(/[^a-z0-9/_-]/gi, "");
  const data = await img.webp({ quality: 86 }).toBuffer();
  if (blobStorage) {
    // A plain abort (not AbortSignal.timeout, whose TimeoutError the client retries) ends a stuck upload.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 60_000);
    try {
      const blob = await put(`uploads/${safeDir}/${name}`, data, { access: "public", contentType: "image/webp", addRandomSuffix: false, cacheControlMaxAge: 31536000, abortSignal: abort.signal });
      return { url: blob.url };
    } catch (e) {
      console.error("[uploads] Vercel Blob upload failed", e);
      const reason = (e as Error).message?.replace(/^Vercel Blob:\s*/i, "").slice(0, 160) || "unknown error";
      // Product photos must be public: a private Blob store refuses public uploads.
      const hint = /private|access/i.test(reason) ? ". Connect a Blob store with public access (Vercel → Storage)" : ". Try again in a moment";
      return { error: `the image could not be stored in Vercel Blob (${reason})${hint}` };
    } finally {
      clearTimeout(timer);
    }
  }
  const target = path.join(ROOT, safeDir);
  await fs.mkdir(target, { recursive: true });
  await fs.writeFile(path.join(target, name), data);
  return { url: `/uploads/${safeDir}/${name}` };
}

const isBlobUrl = (url: string) => {
  try {
    return new URL(url).hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
};

/** Removes a previously uploaded file. Demo renders, the store's bundled photos and other URLs are ignored. */
export async function deleteUpload(url: string) {
  if (isBlobUrl(url)) {
    if (!blobStorage) return;
    // A leftover file costs a little storage; a failed delete must not break the admin action.
    await del(url).catch((e) => console.error("[uploads] Vercel Blob delete failed", e));
    return;
  }
  if (!url.startsWith("/uploads/")) return;
  const file = path.resolve(ROOT, url.slice("/uploads/".length));
  if (!file.startsWith(ROOT + path.sep)) return;
  await fs.rm(file, { force: true });
}
