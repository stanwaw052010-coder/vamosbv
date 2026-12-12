import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

const ROOT = path.resolve(process.cwd(), "storage/uploads");
const MAX_BYTES = 15 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "tiff", "gif"]);

/**
 * Validates an uploaded image by decoding it (not by its extension), strips metadata,
 * auto-rotates, limits it to 2000 px and stores it as WebP under storage/uploads.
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
  const target = path.join(ROOT, safeDir);
  await fs.mkdir(target, { recursive: true });
  await img.webp({ quality: 86 }).toFile(path.join(target, name));
  return { url: `/uploads/${safeDir}/${name}` };
}

/** Removes a previously uploaded file. Demo renders and external URLs are ignored. */
export async function deleteUpload(url: string) {
  if (!url.startsWith("/uploads/")) return;
  const file = path.resolve(ROOT, url.slice("/uploads/".length));
  if (!file.startsWith(ROOT + path.sep)) return;
  await fs.rm(file, { force: true });
}
