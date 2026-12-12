import { cn } from "@/lib/cn";

export function SectionHeading({ eyebrow, title, action, className, tone = "dark", index }: { eyebrow?: string; title: React.ReactNode; action?: React.ReactNode; className?: string; tone?: "dark" | "light"; index?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-5", className)}>
      <div className="max-w-3xl">
        {eyebrow && (
          <p className={cn("t-eyebrow mb-4 flex items-center gap-3", tone === "dark" ? "text-ink-soft" : "text-chalk/70")}>
            {index && <span className={tone === "dark" ? "text-court-600" : "text-optic"}>{index}</span>}
            <span className={cn("h-px w-8", tone === "dark" ? "bg-ink/25" : "bg-chalk/30")} />
            {eyebrow}
          </p>
        )}
        <h2 className={cn("t-heading text-[clamp(2rem,4.4vw,3.6rem)]", tone === "light" && "text-chalk")}>{title}</h2>
      </div>
      {action}
    </div>
  );
}
