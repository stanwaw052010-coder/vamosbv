import fs from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { blobStorage, uploadsRoot as ROOT } from "@/lib/storage";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
// Uploaded files get a new random name, so a URL always means the same image: let browsers and the CDN keep it.
const CACHE = "public, max-age=31536000, s-maxage=31536000, immutable";
const notFound = () => new Response("Not found", { status: 404 });

/**
 * Serves images uploaded through the admin: files on disk (stored outside /public so they work
 * after build), or, on a host with a private Vercel Blob store, the store's files under uploads/.
 */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path: parts } = await ctx.params;
  if (!parts.length || !parts.every((p) => SEGMENT.test(p))) return notFound();
  const type = TYPES[path.extname(parts[parts.length - 1]).toLowerCase()];
  if (!type) return notFound();

  const file = path.resolve(ROOT, ...parts);
  if (file.startsWith(ROOT + path.sep)) {
    try {
      return new Response(await fs.readFile(file), { headers: { "Content-Type": type, "Cache-Control": CACHE } });
    } catch {
      // not on disk: look in Blob
    }
  }

  if (blobStorage) {
    try {
      const result = await get(`uploads/${parts.join("/")}`, { access: "private" });
      if (result?.statusCode === 200) {
        return new Response(result.stream, { headers: { "Content-Type": result.blob.contentType || type, "Cache-Control": CACHE } });
      }
    } catch (e) {
      console.error("[uploads] Vercel Blob read failed", e);
    }
  }
  return notFound();
}
