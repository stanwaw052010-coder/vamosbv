/**
 * The string finder and the racket finder: short quizzes that rank products from the live catalogue.
 * Pure functions (no database), so they run in the browser. Reasons are keys; the UI localises them.
 */
import type { ProductSummary } from "@/lib/catalog/types";
import type { StringOption, StringRatings } from "./shared";
import { roundTension } from "./shared";

// ─── String finder ──────────────────────────────────────────────────────────
export type Priority = keyof StringRatings;
export const PRIORITIES: Priority[] = ["power", "control", "spin", "comfort", "durability"];

export type StringQuiz = {
  priorities: Priority[];
  arm: "no" | "sometimes" | "yes";
  breaks: "rarely" | "monthly" | "weekly";
  level: "starter" | "club" | "competitive";
};

export type StringReason = Priority | "arm" | "breaks";
export type StringPick = { option: StringOption; score: number; reasons: StringReason[] };

/** Typical profile of each material, used when the store has not rated a string itself. */
const MATERIAL_PROFILE: Record<string, StringRatings> = {
  polyester: { power: 2, control: 5, spin: 4, comfort: 2, durability: 5 },
  "shaped-poly": { power: 2, control: 4, spin: 5, comfort: 2, durability: 4 },
  multifilament: { power: 4, control: 3, spin: 2, comfort: 5, durability: 2 },
  "synthetic-gut": { power: 3, control: 3, spin: 2, comfort: 3, durability: 3 },
  "natural-gut": { power: 5, control: 4, spin: 3, comfort: 5, durability: 2 },
  hybrid: { power: 3, control: 4, spin: 4, comfort: 4, durability: 4 },
};
const NEUTRAL: StringRatings = { power: 3, control: 3, spin: 3, comfort: 3, durability: 3 };
const isPoly = (m: string | null) => m === "polyester" || m === "shaped-poly";

export const profileOf = (o: StringOption): StringRatings => o.ratings ?? MATERIAL_PROFILE[o.material ?? ""] ?? NEUTRAL;

export function recommendStrings(options: StringOption[], q: StringQuiz, limit = 3) {
  const weight: StringRatings = { power: 1, control: 1, spin: 1, comfort: 1, durability: 1 };
  for (const p of q.priorities) weight[p] += 3;
  if (q.arm === "yes") weight.comfort += 4;
  if (q.arm === "sometimes") weight.comfort += 2;
  if (q.breaks === "weekly") weight.durability += 4;
  if (q.breaks === "monthly") weight.durability += 2;
  if (q.level === "starter") {
    weight.comfort += 1;
    weight.power += 1;
  }

  const picks: StringPick[] = options
    .filter((o) => o.available)
    .map((o) => {
      const r = profileOf(o);
      let score = PRIORITIES.reduce((n, k) => n + weight[k] * r[k], 0);
      // Stiff polyester is hard on sore arms and on beginners' timing.
      if (q.arm === "yes" && isPoly(o.material) && r.comfort <= 3) score -= 10;
      if (q.level === "starter" && isPoly(o.material) && r.comfort <= 2) score -= 5;
      if (q.breaks === "weekly" && r.durability <= 2) score -= 8;
      const reasons: StringReason[] = [];
      if (q.arm !== "no" && r.comfort >= 4) reasons.push("arm");
      if (q.breaks === "weekly" && r.durability >= 4) reasons.push("breaks");
      const strongest = [...PRIORITIES].filter((k) => r[k] >= 4).sort((a, b) => weight[b] * r[b] - weight[a] * r[a]);
      for (const k of strongest) if (reasons.length < 3 && !(k === "comfort" && reasons.includes("arm")) && !(k === "durability" && reasons.includes("breaks"))) reasons.push(k);
      return { option: o, score, reasons };
    })
    .sort((a, b) => b.score - a.score || Number(a.option.priceOnRequest) - Number(b.option.priceOnRequest) || a.option.price - b.option.price);

  return { picks: picks.slice(0, limit), tension: recommendTension(picks[0]?.option.material ?? null, q) };
}

/** A sensible starting tension range in kg. The racket's own range (printed on the frame) always wins. */
export function recommendTension(material: string | null, q: Pick<StringQuiz, "priorities" | "arm">) {
  let [min, max] = isPoly(material) ? [22, 24] : material === "hybrid" ? [22, 25] : [23, 26];
  if (q.arm === "yes") [min, max] = [min - 1, max - 1];
  if (q.priorities.includes("control") && !q.priorities.includes("power")) [min, max] = [min + 1, max + 1];
  if (q.priorities.includes("power") && !q.priorities.includes("control")) [min, max] = [min - 1, max - 1];
  return { min: roundTension(Math.max(18, min)), max: roundTension(Math.min(28, max)) };
}

// ─── Racket finder ──────────────────────────────────────────────────────────
export type RacketQuiz = {
  who: "adult" | "junior";
  age: "4-6" | "7-8" | "9-10" | "11-12";
  level: "beginner" | "improving" | "club" | "competitive";
  swing: "compact" | "medium" | "full";
  want: "power" | "control" | "spin" | "comfort";
  arm: boolean;
};

export type RacketReason = "weight" | "forgiving" | "precise" | "soft" | "spin" | "control" | "power" | "level" | "length";
export type RacketPick = { product: ProductSummary; score: number; reasons: RacketReason[] };

const num = (v: unknown) => (typeof v === "number" ? v : Number.parseFloat(String(v ?? "")));
const JUNIOR_LENGTH: Record<RacketQuiz["age"], number> = { "4-6": 21, "7-8": 23, "9-10": 25, "11-12": 26 };
const LEVEL_TAGS: Record<RacketQuiz["level"], string[]> = {
  beginner: ["beginner"],
  improving: ["beginner", "intermediate"],
  club: ["intermediate", "advanced"],
  competitive: ["advanced", "pro"],
};
const WEIGHT_CENTER: Record<RacketQuiz["level"], number> = { beginner: 270, improving: 285, club: 300, competitive: 312 };

export function isAdultRacket(p: ProductSummary) {
  // Needs at least one of weight or head size to be scored; a missing one counts as an average fit.
  return p.specs.productType === "racket" && p.specs.juniorLength == null && (Number.isFinite(num(p.specs.weight)) || Number.isFinite(num(p.specs.headSize)));
}
export function isJuniorRacket(p: ProductSummary) {
  return p.specs.productType === "racket" && p.specs.juniorLength != null;
}

export function recommendRackets(products: ProductSummary[], q: RacketQuiz, limit = 3): RacketPick[] {
  const inStock = products.filter((p) => p.stock > 0);
  if (q.who === "junior") {
    const target = JUNIOR_LENGTH[q.age];
    return inStock
      .filter(isJuniorRacket)
      .map((p) => ({ product: p, score: -Math.abs(num(p.specs.juniorLength) - target) * 10, reasons: ["length"] as RacketReason[] }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  const center = WEIGHT_CENTER[q.level] + (q.swing === "full" ? 8 : q.swing === "compact" ? -10 : 0);
  const wantsBigHead = q.want === "power" || q.want === "comfort" || q.level === "beginner";
  const headTarget = wantsBigHead ? 102 : q.want === "control" ? 97.5 : 100;

  return inStock
    .filter(isAdultRacket)
    .map((p) => {
      const s = p.specs;
      const weight = num(s.weight);
      const head = num(s.headSize);
      const ra = num(s.stiffness);
      const levels = Array.isArray(s.level) ? s.level.map(String) : [];
      const reasons: RacketReason[] = [];
      let score = 0;

      if (Number.isFinite(weight)) {
        const wGap = Math.abs(weight - center);
        score -= wGap / 4;
        if (wGap <= 12) reasons.push("weight");
      } else score -= 4;

      if (Number.isFinite(head)) {
        score -= Math.abs(head - headTarget) * 1.2;
        if (head >= 100 && wantsBigHead) reasons.push("forgiving");
        if (head <= 98 && q.want === "control") reasons.push("precise");
      } else score -= 3;

      if (Number.isFinite(ra)) {
        if (q.arm && ra > 64) score -= (ra - 64) * 2;
        if (q.arm && ra <= 64) reasons.push("soft");
        if (q.want === "power") score += (ra - 64) * 0.5;
      }
      const balance = String(s.balanceType ?? "");
      if (q.swing === "compact" && balance !== "headlight") score += 3;
      if (q.swing === "full" && balance === "headlight") score += 3;

      const pattern = String(s.stringPattern ?? "");
      if (q.want === "spin" && /^16x(18|19)$/.test(pattern)) {
        score += 4;
        reasons.push("spin");
      }
      if (q.want === "control" && pattern === "18x20") {
        score += 4;
        reasons.push("control");
      }
      if (q.want === "power" && head >= 100) reasons.push("power");

      if (levels.some((l) => LEVEL_TAGS[q.level].includes(l))) {
        score += 6;
        reasons.push("level");
      } else if (levels.length) score -= 4;

      return { product: p, score, reasons: [...new Set(reasons)].slice(0, 3) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
