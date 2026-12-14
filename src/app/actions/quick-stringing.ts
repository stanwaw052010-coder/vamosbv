"use server";
import { z } from "zod";
import { localeOr } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { clientIp, limit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { createStringingJob, jobsForUser, stringOptions, stringingPricing } from "@/lib/stringing/server";
import { MAX_RACKETS, priceBooking, racketName, setupSummary, type ItemInput } from "@/lib/stringing/shared";
import type { StringingJob } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

/**
 * Quick booking ("book a restring in two clicks"): rackets are brought to the shop and collected there.
 * Either the customer's last booking is repeated as it was, or a short request is made and the string
 * and tension are agreed with the stringer (item mode "advice": labour only, string price on request).
 */

export type QuickInfo = {
  enabled: boolean;
  /** Quick booking needs drop-off at the shop. */
  inStore: boolean;
  labour: number;
  confirmed: boolean;
  address: string;
  contact: { name: string; email: string; phone: string };
  /** The signed-in customer's last booking, when it can be booked again as it is. */
  last: { number: string; lines: string[]; rackets: number; total: number; stringOnRequest: boolean } | null;
};

/** Repeats a job's set-ups with today's catalogue and prices. */
function repeatItems(job: StringingJob): ItemInput[] {
  return job.items.map((i) => ({
    racketBrand: i.racketBrand,
    racketModel: i.racketModel,
    quantity: i.quantity,
    mode: i.mode,
    mainsId: i.mains?.productId ?? null,
    crossesId: i.crosses?.productId ?? null,
    ownString: i.ownString,
    tensionMains: i.tensionMains,
    tensionCrosses: i.tensionCrosses,
    unit: i.unit,
    preStretch: i.preStretch,
    overgrip: i.overgrip,
    stencil: i.stencil,
    notes: i.notes,
  }));
}

async function repeatable(job: StringingJob | undefined, locale: Locale) {
  if (!job) return null;
  const items = repeatItems(job);
  const priced = priceBooking({ items, express: false, returnMethod: "store" }, new Map((await stringOptions(locale)).map((o) => [o.id, o])), await stringingPricing());
  return priced.ok ? { job, quote: priced.quote } : null;
}

export async function quickBookingInfo(localeRaw: string): Promise<QuickInfo> {
  const locale = localeOr(localeRaw);
  const t = getDictionary(locale).stringing;
  const settings = await getSettings();
  const cfg = settings.stringing;
  const user = await getCurrentUser();
  const latestJob = user ? (await jobsForUser(user.id))[0] : undefined;
  const last = cfg.enabled ? await repeatable(latestJob, locale) : null;
  return {
    enabled: cfg.enabled,
    inStore: cfg.dropOff.inStore,
    labour: cfg.labour,
    confirmed: cfg.confirmed,
    address: settings.store.address.trim(),
    contact: { name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone || latestJob?.phone || "" },
    last: last
      ? {
          number: last.job.number,
          lines: last.quote.items.map((i) =>
            [
              `${i.quantity > 1 ? `${i.quantity} × ` : ""}${racketName(i.racketBrand, i.racketModel)} — ${setupSummary(i, t.modeOwn, t.modeAdvice)}`,
              i.preStretch && t.preStretch,
              i.overgrip && t.overgripExtra,
              i.stencil && t.stencilExtra,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
          rackets: last.quote.rackets,
          total: last.quote.total,
          stringOnRequest: last.quote.stringOnRequest,
        }
      : null,
  };
}

const text = (max: number) => z.string().trim().max(max);
const schema = z.object({
  booking: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("repeat"), from: z.string().trim().min(1).max(40) }),
    z.object({ kind: z.literal("request"), racket: text(80), quantity: z.number().int().min(1).max(MAX_RACKETS) }),
  ]),
  notes: text(1000),
  name: text(100).min(2),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().min(6).max(30).regex(/^[+\d][\d\s()./-]+$/),
});

export type QuickResult =
  | { ok: true; number: string; token: string; email: string }
  | { ok: false; error: "invalid" | "disabled" | "dropoff" | "unavailable" | "tooMany"; fields?: string[] };

export async function quickBook(payload: string, localeRaw: string, honeypot: string): Promise<QuickResult> {
  // Honeypot: bots fill every field. Pretend nothing happened.
  if (honeypot) return { ok: false, error: "invalid" };
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return { ok: false, error: "invalid" };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path.at(-1))))] };
  if (!limit(`stringing:${await clientIp()}`, 6, 30 * 60_000)) return { ok: false, error: "tooMany" };

  const v = parsed.data;
  const locale = localeOr(localeRaw);
  const user = await getCurrentUser();
  let items: ItemInput[];
  if (v.booking.kind === "repeat") {
    // Only the signed-in customer's own last booking can be repeated, and only as it is now priced.
    const from = v.booking.from;
    const job = user ? (await jobsForUser(user.id)).find((j) => j.number === from) : undefined;
    if (!job) return { ok: false, error: "unavailable" };
    items = repeatItems(job);
  } else {
    items = [
      {
        racketBrand: "",
        racketModel: v.booking.racket || getDictionary(locale).quick.racketTbd,
        quantity: v.booking.quantity,
        mode: "advice",
        mainsId: null,
        crossesId: null,
        ownString: null,
        tensionMains: 0,
        tensionCrosses: 0,
        unit: "kg",
        preStretch: false,
        overgrip: false,
        stencil: false,
        notes: null,
      },
    ];
  }

  const res = await createStringingJob(
    {
      items,
      express: false,
      dropOff: "store",
      returnMethod: "store",
      returnAddress: null,
      preferredDate: null,
      name: v.name,
      email: v.email,
      phone: v.phone,
      notes: v.notes || null,
      locale,
    },
    user?.id ?? null,
  );
  if (!res.ok) return { ok: false, error: res.error === "disabled" || res.error === "dropoff" ? res.error : "unavailable" };
  return { ok: true, number: res.job.number, token: res.job.accessToken, email: res.job.email };
}
