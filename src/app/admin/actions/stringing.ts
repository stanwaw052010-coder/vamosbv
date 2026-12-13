"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import type { StringingStatus } from "@/lib/db/schema";
import { requireAdminRole, requireStaff } from "@/lib/auth/session";
import { getSettings, saveSetting } from "@/lib/settings";
import { readLocalized, toCents } from "@/lib/admin/forms";
import { getJobById, setJobStatus } from "@/lib/stringing/server";
import { STRINGING_STATUSES } from "@/lib/stringing/shared";

const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
const back = (path: string, msg: string, error = false): never => redirect(`${path}${path.includes("?") ? "&" : "?"}${error ? "error" : "saved"}=${encodeURIComponent(msg)}`);
const LABEL: Record<StringingStatus, string> = { requested: "Booked", received: "Received", in_progress: "Stringing", ready: "Ready", completed: "Completed", cancelled: "Cancelled" };

/** Status change from the job page or the quick buttons in the list (`return` = where to go back to). */
export async function changeJobStatus(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const to = str(form, "return") || `/admin/stringing/${id}`;
  const status = z.enum(STRINGING_STATUSES as [StringingStatus, ...StringingStatus[]]).safeParse(form.get("status"));
  const job = await getJobById(id);
  if (!job || !status.success) return back(to, "Invalid status.", true);
  if (job.status === "completed" || job.status === "cancelled") return back(to, "This booking is closed.", true);
  const tracking = str(form, "tracking", 64);
  await setJobStatus(id, status.data, {
    actor: `staff:${user.name}`,
    note: str(form, "note", 500) || null,
    notify: form.get("notify") === "on",
    tracking: tracking || undefined,
  });
  revalidatePath("/admin", "layout");
  back(to, `${job.number}: ${LABEL[status.data]}.`);
}

export async function addJobNote(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const job = await getJobById(id);
  const note = str(form, "note", 1000);
  if (!job) return back("/admin/stringing", "Booking not found.", true);
  if (!note) return back(`/admin/stringing/${id}`, "Write a note first.", true);
  // Notes are stored as an event with the job's current status, marked by the "note:" actor prefix.
  await db.insert(s.stringingEvents).values({ jobId: id, status: job.status, note, actor: `note:${user.name}` }).run();
  back(`/admin/stringing/${id}`, "Note added.");
}

/** Records payment at the counter. The final amount may differ from the estimate (e.g. a different string). */
export async function markJobPaid(form: FormData) {
  const user = await requireStaff();
  const id = Number(form.get("id"));
  const job = await getJobById(id);
  if (!job) return back("/admin/stringing", "Booking not found.", true);
  const method = z.enum(["cash", "card", "transfer", "other"]).safeParse(form.get("method"));
  if (!method.success) return back(`/admin/stringing/${id}`, "Choose how the customer paid.", true);
  const amountRaw = str(form, "amount");
  const amount = amountRaw ? toCents(amountRaw) : job.total;
  if (amount == null || amount < 0) return back(`/admin/stringing/${id}`, "Enter the amount paid, e.g. 32.50.", true);
  await db.transaction(async (tx) => {
    await tx.update(s.stringingJobs).set({ paymentStatus: "paid", paymentMethod: method.data, paidAt: new Date(), total: amount, updatedAt: new Date() }).where(eq(s.stringingJobs.id, id)).run();
    const changed = amount !== job.total ? ` · total changed from €${(job.total / 100).toFixed(2)} to €${(amount / 100).toFixed(2)}` : "";
    await tx.insert(s.stringingEvents).values({ jobId: id, status: job.status, note: `Paid by ${method.data} · €${(amount / 100).toFixed(2)}${changed}`, actor: `note:${user.name}` }).run();
  });
  revalidatePath("/admin", "layout");
  back(`/admin/stringing/${id}`, "Payment recorded.");
}

export async function saveStringingSettings(form: FormData) {
  await requireAdminRole();
  const cfg = (await getSettings()).stringing;
  const money = (k: string, label: string) => {
    const v = str(form, k);
    const c = toCents(v);
    if (c == null || c < 0) return back("/admin/settings#stringing", `${label}: enter an amount like 15 or 15.50.`, true);
    return c;
  };
  const inStore = form.get("dropInStore") === "on";
  const byPost = form.get("dropByPost") === "on";
  if (!inStore && !byPost) back("/admin/settings#stringing", "Allow at least one way to drop off rackets.", true);
  await saveSetting("stringing", {
    ...cfg,
    enabled: form.get("enabled") === "on",
    confirmed: form.get("confirmed") === "on",
    labour: money("labour", "Labour"),
    ownStringLabour: money("ownStringLabour", "Labour with own string"),
    turnaround: readLocalized(form, "turnaround", 120),
    express: { enabled: form.get("expressEnabled") === "on", price: money("expressPrice", "Express"), turnaround: readLocalized(form, "expressTurnaround", 120) },
    overgrip: { enabled: form.get("overgripEnabled") === "on", price: money("overgripPrice", "Overgrip") },
    stencil: { enabled: form.get("stencilEnabled") === "on", price: money("stencilPrice", "Stencil") },
    dropOff: { inStore, byPost },
    returnByPost: { enabled: form.get("returnPostEnabled") === "on", price: money("returnPostPrice", "Return by post") },
    instructions: readLocalized(form, "instructions", 4000),
  });
  revalidatePath("/", "layout");
  back("/admin/settings#stringing", "Stringing settings saved.");
}
