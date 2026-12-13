import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import type { ShippingAddress, StringingJob, StringingStatus } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { getAllProducts } from "@/lib/catalog/queries";
import { isPriceOnRequest, type ProductSummary } from "@/lib/catalog/types";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email/send";
import { stringingBookedEmail, stringingStaffEmail, stringingStatusEmail } from "@/lib/email/templates";
import { priceBooking, type ItemInput, type StringOption, type StringingPricing } from "./shared";

const RATING_KEYS = ["power", "control", "spin", "comfort", "durability"] as const;

export const isStringProduct = (p: ProductSummary) => p.categorySlug === "strings" || p.specs.productType === "string";

/**
 * Per-racket string price: the admin's stringing price, else the "set" variant, else a single-variant
 * product's price. Null means "price on request": the string can be booked and the store confirms its price.
 */
function racketPrice(p: ProductSummary): number | null {
  if (p.stringingPrice) return p.stringingPrice;
  const set = p.variants.find((v) => v.value === "set");
  if (set && set.price > 0) return set.price;
  return !p.optionKey && p.price > 0 ? p.price : null;
}

/** "1.3" → "1.30" (admin edits can store the gauge as a number); "1.25/1.30" stays as it is. */
function formatGauge(g: unknown): string | null {
  if (g == null || g === "") return null;
  const s = String(g);
  return /^\d+(\.\d+)?$/.test(s) ? Number(s).toFixed(2) : s;
}

function toOption(p: ProductSummary): StringOption {
  const ratings = RATING_KEYS.every((k) => Number.isFinite(Number(p.specs[k])))
    ? (Object.fromEntries(RATING_KEYS.map((k) => [k, Number(p.specs[k])])) as StringOption["ratings"])
    : null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    tagline: p.tagline,
    gauge: formatGauge(p.specs.gauge),
    material: p.specs.material != null ? String(p.specs.material) : null,
    colorFamily: p.specs.colorFamily != null ? String(p.specs.colorFamily) : null,
    image: p.images[0] ?? null,
    price: racketPrice(p) ?? 0,
    priceOnRequest: racketPrice(p) == null,
    // A set or a reel in stock (the store cuts a set from a reel). A product on "price on request"
    // has no stock count in the admin yet, so the store confirms availability with the customer.
    available: p.stock > 0 || isPriceOnRequest(p),
    isDemo: p.isDemo,
    ratings,
  };
}

/**
 * Strings from the live catalogue that can be used for stringing (active products in the Strings category).
 * Order: available first, the store's own strings before demo ones, priced before "price on request", cheapest first.
 */
export async function stringOptions(locale: Locale): Promise<StringOption[]> {
  return (await getAllProducts(locale))
    .filter(isStringProduct)
    .map(toOption)
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        Number(a.isDemo) - Number(b.isDemo) ||
        Number(a.priceOnRequest) - Number(b.priceOnRequest) ||
        a.price - b.price,
    );
}

export async function stringingPricing(): Promise<StringingPricing> {
  const c = (await getSettings()).stringing;
  return {
    confirmed: c.confirmed,
    labour: c.labour,
    ownStringLabour: c.ownStringLabour,
    express: { enabled: c.express.enabled, price: c.express.price },
    overgrip: c.overgrip,
    stencil: c.stencil,
    dropOff: c.dropOff,
    returnByPost: c.returnByPost,
  };
}

async function newNumber() {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 10; i++) {
    const n = `ST${stamp}-${randomInt(1000, 9999)}`;
    if (!await db.select({ id: s.stringingJobs.id }).from(s.stringingJobs).where(eq(s.stringingJobs.number, n)).get()) return n;
  }
  return `ST${stamp}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export type BookingInput = {
  items: ItemInput[];
  express: boolean;
  dropOff: "store" | "post";
  returnMethod: "store" | "post";
  returnAddress: ShippingAddress | null;
  preferredDate: string | null;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  locale: Locale;
};

export type CreateJobResult = { ok: true; job: StringingJob } | { ok: false; error: "disabled" | "dropoff" | "string" | "unavailable" | "option" | "rackets" };

/** Creates a stringing job. Prices are recomputed here from the catalogue and the settings. */
export async function createStringingJob(input: BookingInput, userId: number | null): Promise<CreateJobResult> {
  const cfg = (await getSettings()).stringing;
  if (!cfg.enabled) return { ok: false, error: "disabled" };
  if ((input.dropOff === "store" && !cfg.dropOff.inStore) || (input.dropOff === "post" && !cfg.dropOff.byPost)) return { ok: false, error: "dropoff" };
  const strings = new Map((await stringOptions(input.locale)).map((o) => [o.id, o]));
  const priced = priceBooking(input, strings, await stringingPricing());
  if (!priced.ok) return priced;
  const q = priced.quote;

  // Picked before the transaction: it reads through its own connection.
  const number = await newNumber();
  const job = await db.transaction(async (tx) => {
    const row = await tx
      .insert(s.stringingJobs)
      .values({
        number,
        accessToken: randomBytes(24).toString("base64url"),
        userId,
        email: input.email.toLowerCase(),
        phone: input.phone,
        customerName: input.name,
        locale: input.locale,
        items: q.items,
        express: input.express,
        dropOff: input.dropOff,
        returnMethod: input.returnMethod,
        returnAddress: input.returnMethod === "post" ? input.returnAddress : null,
        preferredDate: input.preferredDate,
        notes: input.notes,
        rackets: q.rackets,
        subtotal: q.subtotal,
        returnShipping: q.returnShipping,
        total: q.total,
      })
      .returning()
      .get();
    await tx.insert(s.stringingEvents).values({ jobId: row.id, status: "requested", note: "Запись через сайт", actor: "customer" }).run();
    return row;
  });

  await sendEmail({ to: job.email, ...await stringingBookedEmail(job), kind: "stringing_booked" });
  const staff = process.env.STORE_NOTIFICATIONS_EMAIL || (await getSettings()).store.email;
  if (staff) await sendEmail({ to: staff, ...await stringingStaffEmail(job), kind: "staff_stringing", replyTo: job.email });
  return { ok: true, job };
}

export const getJobByNumber = async (number: string) => await db.select().from(s.stringingJobs).where(eq(s.stringingJobs.number, number)).get() ?? null;
export const getJobById = async (id: number) => await db.select().from(s.stringingJobs).where(eq(s.stringingJobs.id, id)).get() ?? null;
export const getJobEvents = (jobId: number) => db.select().from(s.stringingEvents).where(eq(s.stringingEvents.jobId, jobId)).orderBy(s.stringingEvents.createdAt, s.stringingEvents.id).all();
export const jobsForUser = (userId: number) => db.select().from(s.stringingJobs).where(eq(s.stringingJobs.userId, userId)).orderBy(desc(s.stringingJobs.createdAt)).all();

/** A job the visitor may see: by its access token, or because it belongs to the signed-in customer. */
export async function jobForViewer(number: string, token: string | null, userId: number | null) {
  const j = await getJobByNumber(number);
  if (!j) return null;
  const tokenOk = !!token && token.length === j.accessToken.length && token === j.accessToken;
  if (!tokenOk && !(userId && j.userId === userId)) return null;
  return j;
}

/** Statuses the customer is emailed about. */
const NOTIFY: StringingStatus[] = ["received", "ready", "completed", "cancelled"];

export async function setJobStatus(id: number, status: StringingStatus, opts: { actor: string; note?: string | null; notify: boolean; tracking?: string | null }) {
  const j = await getJobById(id);
  if (!j) return null;
  await db.transaction(async (tx) => {
    await tx.update(s.stringingJobs)
      .set({ status, trackingNumber: opts.tracking ?? j.trackingNumber, updatedAt: new Date() })
      .where(eq(s.stringingJobs.id, id))
      .run();
    await tx.insert(s.stringingEvents).values({ jobId: id, status, note: opts.note || null, actor: opts.actor }).run();
  });
  const updated = (await getJobById(id))!;
  if (opts.notify && NOTIFY.includes(status)) await sendEmail({ to: updated.email, ...await stringingStatusEmail(updated), kind: `stringing_${status}` });
  return updated;
}
