import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { BlobError, BlobRequestAbortedError, BlobServiceNotAvailable, BlobStoreNotFoundError, BlobStoreSuspendedError, del, put } from "@vercel/blob";
import { blobStorage, uploadsRoot as ROOT } from "@/lib/storage";

const MAX_BYTES = 15 * 1024 * 1024;

type Access = "public" | "private";
/** A Blob store is either public or private: learned from the first upload this server instance makes. */
let storeAccess: Access | null = null;

/**
 * Stores an image in Vercel Blob and returns the URL to save. Files in a public store are served
 * by the Blob CDN; files in a private store need the token, so the store serves them at /uploads/…
 * (app/uploads/[...path]/route.ts).
 */
async function putBlob(pathname: string, data: Buffer, abortSignal: AbortSignal): Promise<string> {
  let failure: unknown;
  for (const access of storeAccess ? [storeAccess] : (["public", "private"] as const)) {
    try {
      const blob = await put(pathname, data, { access, contentType: "image/webp", addRandomSuffix: false, cacheControlMaxAge: 31536000, abortSignal });
      storeAccess = access;
      return access === "public" ? blob.url : `/${pathname}`;
    } catch (e) {
      failure = e;
      // Only a refusal from the store can mean "other access type": stop on timeouts and outages.
      const refusal = e instanceof BlobError && !(e instanceof BlobRequestAbortedError || e instanceof BlobServiceNotAvailable || e instanceof BlobStoreNotFoundError || e instanceof BlobStoreSuspendedError);
      if (!refusal) break;
    }
  }
  throw failure;
}
const FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "tiff", "gif"]);

/**
 * Validates an uploaded image by decoding it (not by its extension), strips metadata,
 * auto-rotates, limits it to 2000 px and stores it as WebP: in Vercel Blob when it is connected
 * (BLOB_READ_WRITE_TOKEN; public or private store), otherwise under storage/uploads.
 * With `whiteCanvas`, transparency is flattened to white and the image is centred on a
 * white 4:5 canvas — matching the store's product photography.
 */
export async function saveImageUpload(file: File, dir: string, opts: { whiteCanvas?: boolean } = {}): Promise<{ url: string } | { error: string }> {
  if (file.size > MAX_BYTES) return { error: "файл больше 15 МБ" };
  const buf = Buffer.from(await file.arrayBuffer());
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    return { error: "это не изображение или файл повреждён" };
  }
  if (!meta.format || !FORMATS.has(meta.format)) return { error: "неподдерживаемый формат (используйте JPG, PNG, WebP или AVIF)" };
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
      return { url: await putBlob(`uploads/${safeDir}/${name}`, data, abort.signal) };
    } catch (e) {
      console.error("[uploads] Vercel Blob upload failed", e);
      const reason = (e as Error).message?.replace(/^Vercel Blob:\s*/i, "").slice(0, 160) || "неизвестная ошибка";
      return { error: `не удалось сохранить фото в Vercel Blob (${reason}). Попробуйте ещё раз через минуту` };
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
  // On a host with a private Blob store, /uploads/… is the store's file.
  if (blobStorage) await del(url.slice(1)).catch((e) => console.error("[uploads] Vercel Blob delete failed", e));
  const file = path.resolve(ROOT, url.slice("/uploads/".length));
  if (!file.startsWith(ROOT + path.sep)) return;
  await fs.rm(file, { force: true });
}
