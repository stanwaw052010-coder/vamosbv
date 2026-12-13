import type { StringingStatus } from "@/lib/db/schema";
import type { Tone } from "@/components/admin/ui";

export const JOB_LABEL: Record<StringingStatus, string> = {
  requested: "Новая запись",
  received: "Ракетка получена",
  in_progress: "В работе",
  ready: "Готова к выдаче",
  completed: "Выдана",
  cancelled: "Отменена",
};

/** Button text for moving a booking to this status. */
export const JOB_ACTION: Record<StringingStatus, string> = {
  requested: "Новая запись",
  received: "Ракетка получена",
  in_progress: "Начать перетяжку",
  ready: "Готова к выдаче",
  completed: "Выдана клиенту",
  cancelled: "Отменить запись",
};

export const JOB_TONE: Record<StringingStatus, Tone> = {
  requested: "neutral",
  received: "optic",
  in_progress: "optic",
  ready: "green",
  completed: "dark",
  cancelled: "clay",
};

/** Allowed next steps; the first one is the usual next step (quick button). */
export const JOB_NEXT: Record<StringingStatus, StringingStatus[]> = {
  requested: ["received", "cancelled"],
  received: ["in_progress", "ready", "cancelled"],
  in_progress: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};
