import type { FestiveConfig } from "./settings-schema";

/**
 * The New Year look. `before`: counting down to 1 January of `year`; `after`: the first days of `year`.
 * null when the look is off.
 */
export type Festive = { phase: "before"; days: number; year: number } | { phase: "after"; year: number } | null;

const DAY = 86_400_000;

/** Today's date in Brussels, where the store is. */
function brusselsDate(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export function festiveState(mode: FestiveConfig["newYear"], now = new Date()): Festive {
  if (mode === "off") return null;
  const { y, m, d } = brusselsDate(now);
  const inSeason = m === 12 || (m === 1 && d <= 10);
  if (mode === "auto" && !inSeason) return null;
  // Switched on by hand outside the season: the second half of the year counts down to the next one.
  if (m >= 7) return { phase: "before", days: Math.round((Date.UTC(y + 1, 0, 1) - Date.UTC(y, m - 1, d)) / DAY), year: y + 1 };
  return { phase: "after", year: y };
}
