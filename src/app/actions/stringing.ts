"use server";
import { z } from "zod";
import { localeOr } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { clientIp, limit } from "@/lib/rate-limit";
import { createStringingJob } from "@/lib/stringing/server";
import { MAX_RACKETS, TENSION_MAX, TENSION_MIN } from "@/lib/stringing/shared";

const text = (max: number) => z.string().trim().max(max);
// 0 = to be agreed with the stringer (quick booking); otherwise within the machine's range.
const tension = z.number().min(0).max(TENSION_MAX);

const itemSchema = z
  .object({
    racketBrand: text(40),
    racketModel: text(80).min(1),
    quantity: z.number().int().min(1).max(MAX_RACKETS),
    mode: z.enum(["catalog", "hybrid", "own", "advice"]),
    mainsId: z.number().int().positive().nullable(),
    crossesId: z.number().int().positive().nullable(),
    ownString: text(120).nullable(),
    tensionMains: tension,
    tensionCrosses: tension,
    unit: z.enum(["kg", "lbs"]),
    preStretch: z.boolean(),
    overgrip: z.boolean(),
    stencil: z.boolean(),
    notes: text(500).nullable(),
  })
  .superRefine((v, ctx) => {
    if ((v.mode === "catalog" || v.mode === "hybrid") && !v.mainsId) ctx.addIssue({ code: "custom", path: ["mainsId"], message: "string" });
    if (v.mode !== "advice" && (v.tensionMains < TENSION_MIN || v.tensionCrosses < TENSION_MIN)) ctx.addIssue({ code: "custom", path: ["tensionMains"], message: "tension" });
    if (v.mode === "hybrid" && !v.crossesId) ctx.addIssue({ code: "custom", path: ["crossesId"], message: "string" });
    if (v.mode === "own" && !v.ownString) ctx.addIssue({ code: "custom", path: ["ownString"], message: "own" });
  });

const bookingSchema = z
  .object({
    items: z.array(itemSchema).min(1).max(MAX_RACKETS),
    express: z.boolean(),
    dropOff: z.enum(["store", "post"]),
    returnMethod: z.enum(["store", "post"]),
    returnAddress: z
      .object({
        fullName: text(100).min(2),
        line1: text(120).min(3),
        line2: text(120).optional(),
        postalCode: z.string().trim().regex(/^\d{4}$/),
        city: text(80).min(2),
        country: z.literal("BE"),
      })
      .nullable(),
    preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    name: text(100).min(2),
    email: z.string().trim().toLowerCase().email().max(200),
    phone: z.string().trim().min(6).max(30).regex(/^[+\d][\d\s()./-]+$/),
    notes: text(1000).nullable(),
    terms: z.literal(true),
  })
  .superRefine((v, ctx) => {
    if (v.returnMethod === "post" && !v.returnAddress) ctx.addIssue({ code: "custom", path: ["returnAddress"], message: "address" });
    if (v.items.reduce((n, i) => n + i.quantity, 0) > MAX_RACKETS) ctx.addIssue({ code: "custom", path: ["items"], message: "rackets" });
  });

export type BookingResult =
  | { ok: true; number: string; token: string }
  | { ok: false; error: "invalid" | "disabled" | "dropoff" | "string" | "unavailable" | "option" | "rackets" | "tooMany"; fields?: string[] };

/** Books a stringing job. The browser sends its form state as JSON; prices are recomputed on the server. */
export async function bookStringing(payload: string, locale: string, honeypot: string): Promise<BookingResult> {
  // Honeypot: bots fill every field. Pretend nothing happened.
  if (honeypot) return { ok: false, error: "invalid" };
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return { ok: false, error: "invalid" };
  }
  const parsed = bookingSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid", fields: [...new Set(parsed.error.issues.map((i) => i.path.join(".")))] };
  if (!limit(`stringing:${await clientIp()}`, 6, 30 * 60_000)) return { ok: false, error: "tooMany" };

  const v = parsed.data;
  const user = await getCurrentUser();
  const res = await createStringingJob(
    {
      items: v.items,
      express: v.express,
      dropOff: v.dropOff,
      returnMethod: v.returnMethod,
      returnAddress: v.returnAddress ? { ...v.returnAddress, line2: v.returnAddress.line2 || undefined } : null,
      preferredDate: v.preferredDate,
      name: v.name,
      email: v.email,
      phone: v.phone,
      notes: v.notes || null,
      locale: localeOr(locale),
    },
    user?.id ?? null,
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, number: res.job.number, token: res.job.accessToken };
}
