import type { StringingStatus } from "@/lib/db/schema";
import type { Tone } from "@/components/admin/ui";

export const JOB_LABEL: Record<StringingStatus, string> = {
  requested: "Booked",
  received: "Received",
  in_progress: "Stringing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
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
