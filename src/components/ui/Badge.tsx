import { cn } from "@/lib/cn";

const tones = {
  new: "bg-court-900 text-chalk",
  sale: "bg-clay text-chalk",
  neutral: "bg-paper text-ink border border-line",
  optic: "bg-optic text-court-950",
  demo: "bg-transparent text-ink-mute border border-dashed border-line-strong",
};
export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return <span className={cn("t-label inline-flex h-6 items-center rounded-full px-2.5 text-[0.625rem] leading-none", tones[tone], className)}>{children}</span>;
}
