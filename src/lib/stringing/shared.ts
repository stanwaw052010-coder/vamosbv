/**
 * Racket stringing service: types, constants and pricing shared by the server and the booking form.
 * The server always re-prices a booking with `priceBooking`; the browser uses the same function
 * only to show a live estimate.
 */
import type { StringingItem, StringingLine, StringingStatus } from "@/lib/db/schema";

export const STRINGING_STATUSES: StringingStatus[] = ["requested", "received", "in_progress", "ready", "completed", "cancelled"];
/** The normal path of a job, in order (cancelled is outside it). */
export const STRINGING_FLOW: StringingStatus[] = ["requested", "received", "in_progress", "ready", "completed"];

/** Tension limits accepted by the booking form, in kg (≈ 33–77 lbs). */
export const TENSION_MIN = 15;
export const TENSION_MAX = 35;
export const TENSION_DEFAULT = 23;
export const MAX_RACKETS = 10;

const LBS_PER_KG = 2.20462;
export const kgToLbs = (kg: number) => Math.round(kg * LBS_PER_KG * 10) / 10;
export const lbsToKg = (lbs: number) => Math.round((lbs / LBS_PER_KG) * 10) / 10;
/** Tensions are stored in kg with 0.1 precision, so a tension entered in lbs survives the round trip. */
export const roundTension = (kg: number) => Math.round(kg * 10) / 10;

/** Racket brands offered in the booking form (the customer's own racket); "Other" allows free text. */
export const RACKET_BRANDS = ["Babolat", "Wilson", "Head", "Yonex", "Prince", "Tecnifibre", "Dunlop", "Völkl", "ProKennex", "Solinco", "Diadem", "Lacoste"];

export type StringRatings = { power: number; control: number; spin: number; comfort: number; durability: number };

/** A string the shop can put in a racket, as offered in the booking form and the string finder. */
export type StringOption = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  tagline: string;
  gauge: string | null;
  material: string | null;
  /** Colour family key (e.g. "yellow"), shown so colourways of one string can be told apart. */
  colorFamily: string | null;
  image: string | null;
  /** Price of the string for one racket, in cents (stringing price, else the set price). 0 when `priceOnRequest`. */
  price: number;
  /** No per-racket price set yet: the customer can still choose it, the store confirms the string price. */
  priceOnRequest: boolean;
  available: boolean;
  /** Illustrative demo product (listed after the store's own strings). */
  isDemo: boolean;
  ratings: StringRatings | null;
};

/** The part of the stringing settings the booking form needs (no secrets in here). */
export type StringingPricing = {
  confirmed: boolean;
  labour: number;
  ownStringLabour: number;
  express: { enabled: boolean; price: number };
  overgrip: { enabled: boolean; price: number };
  stencil: { enabled: boolean; price: number };
  dropOff: { inStore: boolean; byPost: boolean };
  returnByPost: { enabled: boolean; price: number };
};

/** One racket set-up as entered in the booking form (before pricing). */
export type ItemInput = {
  racketBrand: string;
  racketModel: string;
  quantity: number;
  mode: "catalog" | "hybrid" | "own" | "advice";
  mainsId: number | null;
  crossesId: number | null;
  ownString: string | null;
  tensionMains: number;
  tensionCrosses: number;
  unit: "kg" | "lbs";
  preStretch: boolean;
  overgrip: boolean;
  stencil: boolean;
  notes: string | null;
};

export type BookingQuote = {
  items: StringingItem[];
  rackets: number;
  subtotal: number;
  returnShipping: number;
  total: number;
  /** At least one string is "price on request": the total does not include it yet. */
  stringOnRequest: boolean;
};

export type QuoteError = "string" | "unavailable" | "option" | "rackets";

/** Prices a booking. Returns an error code instead of throwing so the form can show it. */
export function priceBooking(
  input: { items: ItemInput[]; express: boolean; returnMethod: "store" | "post" },
  strings: Map<number, StringOption>,
  cfg: StringingPricing,
): { ok: true; quote: BookingQuote } | { ok: false; error: QuoteError } {
  const rackets = input.items.reduce((n, i) => n + i.quantity, 0);
  if (rackets < 1 || rackets > MAX_RACKETS) return { ok: false, error: "rackets" };
  if (input.express && !cfg.express.enabled) return { ok: false, error: "option" };
  if (input.returnMethod === "post" && !cfg.returnByPost.enabled) return { ok: false, error: "option" };

  const items: StringingItem[] = [];
  for (const it of input.items) {
    const lines: StringingLine[] = [];
    let mains: StringOption | undefined;
    let crosses: StringOption | undefined;
    if (it.mode === "catalog" || it.mode === "hybrid") {
      mains = it.mainsId ? strings.get(it.mainsId) : undefined;
      crosses = it.mode === "hybrid" && it.crossesId ? strings.get(it.crossesId) : undefined;
      if (!mains || (it.mode === "hybrid" && !crosses)) return { ok: false, error: "string" };
      if (!mains.available || (crosses && !crosses.available)) return { ok: false, error: "unavailable" };
    }
    lines.push({ kind: "labour", amount: it.mode === "own" ? cfg.ownStringLabour : cfg.labour });
    // Quick booking: the string is chosen with the stringer, so its price is confirmed later.
    if (it.mode === "advice") lines.push({ kind: "string", amount: 0, onRequest: true });
    // A hybrid uses half a set of each string.
    if (mains) {
      if (mains.priceOnRequest || crosses?.priceOnRequest) lines.push({ kind: "string", amount: 0, onRequest: true });
      else lines.push({ kind: "string", amount: crosses ? Math.round((mains.price + crosses.price) / 2) : mains.price });
    }
    if (it.overgrip) {
      if (!cfg.overgrip.enabled) return { ok: false, error: "option" };
      lines.push({ kind: "overgrip", amount: cfg.overgrip.price });
    }
    if (it.stencil) {
      if (!cfg.stencil.enabled) return { ok: false, error: "option" };
      lines.push({ kind: "stencil", amount: cfg.stencil.price });
    }
    if (input.express) lines.push({ kind: "express", amount: cfg.express.price });
    const snap = (o: StringOption | undefined) => (o ? { productId: o.id, name: o.name, gauge: o.gauge, material: o.material } : null);
    items.push({
      racketBrand: it.racketBrand,
      racketModel: it.racketModel,
      quantity: it.quantity,
      mode: it.mode,
      mains: snap(mains),
      crosses: it.mode === "hybrid" ? snap(crosses) : null,
      ownString: it.mode === "own" ? it.ownString : null,
      tensionMains: it.mode === "advice" ? 0 : roundTension(it.tensionMains),
      tensionCrosses: it.mode === "advice" ? 0 : roundTension(it.tensionCrosses),
      unit: it.unit,
      preStretch: it.preStretch,
      overgrip: it.overgrip,
      stencil: it.stencil,
      notes: it.notes,
      unitPrice: lines.reduce((n, l) => n + l.amount, 0),
      lines,
    });
  }
  const subtotal = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
  const returnShipping = input.returnMethod === "post" ? cfg.returnByPost.price : 0;
  return { ok: true, quote: { items, rackets, subtotal, returnShipping, total: subtotal + returnShipping, stringOnRequest: hasStringOnRequest(items) } };
}

/** True when a job or quote still has a string without a price (the store confirms it). */
export function hasStringOnRequest(items: Pick<StringingItem, "lines">[]) {
  return items.some((i) => i.lines.some((l) => l.kind === "string" && l.onRequest));
}

/** Short one-line description of a racket set-up, e.g. "Strata Poly Tour 1.25 · 23/22 kg". */
/** "Wilson" + "Pro Staff 97" → "Wilson Pro Staff 97", without repeating a brand the customer also typed into the model. */
export function racketName(brand: string, model: string) {
  const b = brand.trim();
  const m = model.trim();
  if (!b) return m;
  const lower = m.toLocaleLowerCase();
  const lb = b.toLocaleLowerCase();
  return lower === lb || lower.startsWith(`${lb} `) ? m : `${b} ${m}`.trim();
}

export function setupSummary(item: Pick<StringingItem, "mode" | "mains" | "crosses" | "ownString" | "tensionMains" | "tensionCrosses" | "unit">, ownLabel: string, adviceLabel = "") {
  if (item.mode === "advice") return adviceLabel;
  const strings =
    item.mode === "own" ? `${ownLabel}${item.ownString ? `: ${item.ownString}` : ""}` : item.mode === "hybrid" ? `${item.mains?.name} / ${item.crosses?.name}` : (item.mains?.name ?? "");
  return `${strings} · ${tensionLabel(item.tensionMains, item.tensionCrosses, item.unit)}`;
}

export function tensionLabel(mains: number, crosses: number, unit: "kg" | "lbs") {
  const f = (kg: number) => (unit === "lbs" ? kgToLbs(kg) : kg);
  const n = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  return mains === crosses ? `${n(f(mains))} ${unit}` : `${n(f(mains))}/${n(f(crosses))} ${unit}`;
}
