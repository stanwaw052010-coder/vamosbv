import Link from "next/link";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";

export function AdminPage({ title, description, actions, back, children }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[84rem] px-5 py-8 sm:px-8 lg:py-10">
      {back && (
        <Link href={back.href} className="mb-4 inline-flex text-sm text-ink-mute hover:text-ink">
          ← {back.label}
        </Link>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-medium tracking-[-0.025em] sm:text-[2rem]">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-sm text-ink-mute">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function Card({ title, description, actions, className, children, pad = true }: { title?: string; description?: React.ReactNode; actions?: React.ReactNode; className?: string; children: React.ReactNode; pad?: boolean }) {
  return (
    <section className={cn("rounded-[10px] border border-line bg-paper", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-medium">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.8125rem] text-ink-mute">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={pad ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const ok = typeof sp.saved === "string" ? sp.saved : null;
  const err = typeof sp.error === "string" ? sp.error : null;
  if (!ok && !err) return null;
  return (
    <p role={err ? "alert" : "status"} className={cn("mb-6 flex items-center gap-2 rounded-[8px] px-4 py-3 text-sm", err ? "bg-clay-soft text-clay-deep" : "bg-court-100/70 text-court-800")}>
      {err ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      {err ?? (ok === "1" ? "Saved." : ok)}
    </p>
  );
}

const TONES = {
  neutral: "bg-sand text-ink-soft",
  green: "bg-court-100 text-court-800",
  optic: "bg-optic-soft text-court-900",
  clay: "bg-clay-soft text-clay-deep",
  dark: "bg-court-900 text-chalk",
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)}>{children}</span>;
}

export const ORDER_TONE: Record<string, Tone> = {
  pending_payment: "neutral",
  paid: "optic",
  processing: "optic",
  shipped: "green",
  delivered: "green",
  cancelled: "clay",
  refunded: "clay",
};
export const ORDER_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-[10px] border border-line bg-paper", className)}>
      <table className="admin-table w-full min-w-[40rem] text-sm">{children}</table>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[10px] border border-dashed border-line-strong px-6 py-12 text-center text-sm text-ink-mute">{children}</div>;
}

export function Label({ children, hint, htmlFor }: { children: React.ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[0.8125rem] font-medium">
      {children}
      {hint && <span className="ml-1.5 font-normal text-ink-mute">{hint}</span>}
    </label>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
      <span className="text-ink-mute">Page {page} of {pages}</span>
      <span className="flex gap-2">
        {page > 1 && <Link className="rounded-full border border-line-strong px-3 py-1.5 hover:border-ink" href={href(page - 1)}>Previous</Link>}
        {page < pages && <Link className="rounded-full border border-line-strong px-3 py-1.5 hover:border-ink" href={href(page + 1)}>Next</Link>}
      </span>
    </nav>
  );
}

export const euro = (cents: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
export const dt = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
export const day = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(d);
