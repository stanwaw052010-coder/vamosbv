import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";

/** Standard page heading for content and utility pages. */
export function PageIntro({ title, eyebrow, lead, crumbs, children }: { title: string; eyebrow?: string; lead?: string; crumbs: Crumb[]; children?: React.ReactNode }) {
  return (
    <header className="container-x pb-10 pt-6 sm:pb-12">
      <Breadcrumbs items={crumbs} />
      {eyebrow && <p className="t-eyebrow mt-10 text-court-600">{eyebrow}</p>}
      <h1 className={`t-display text-[clamp(2.6rem,7vw,5.5rem)] ${eyebrow ? "mt-3" : "mt-10"}`}>{title}</h1>
      {lead && <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-soft sm:text-lg">{lead}</p>}
      {children}
    </header>
  );
}
