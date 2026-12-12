import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "outline" | "ghost" | "light" | "outline-light";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-medium tracking-[-0.01em] transition-[background,color,border-color,transform,box-shadow] duration-300 ease-[var(--ease-out-expo)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
const variants: Record<Variant, string> = {
  primary: "bg-court-900 text-chalk hover:bg-court-700 shadow-[0_1px_0_rgb(255_255_255/0.08)_inset]",
  accent: "bg-optic text-court-950 hover:bg-optic-deep",
  outline: "border border-line-strong text-ink hover:border-ink hover:bg-ink/[0.03]",
  ghost: "text-ink hover:bg-ink/[0.05]",
  light: "bg-chalk text-court-950 hover:bg-white",
  "outline-light": "border border-chalk/30 text-chalk hover:border-chalk hover:bg-chalk/[0.06]",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-5 text-[0.9375rem]",
  lg: "h-[3.25rem] px-7 text-base",
};

type Common = { variant?: Variant; size?: Size; className?: string; arrow?: boolean; children: React.ReactNode };

function Inner({ children, arrow }: { children: React.ReactNode; arrow?: boolean }) {
  return (
    <>
      <span className="relative inline-flex items-center gap-2">{children}</span>
      {arrow && (
        <span className="relative -mr-1 inline-flex h-5 w-5 items-center justify-center overflow-hidden">
          <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover/btn:translate-x-5" strokeWidth={1.8} />
          <ArrowRight className="absolute h-4 w-4 -translate-x-5 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover/btn:translate-x-0" strokeWidth={1.8} />
        </span>
      )}
    </>
  );
}

export function Button({ variant = "primary", size = "md", className, arrow, children, ...props }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      <Inner arrow={arrow}>{children}</Inner>
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, arrow, children, href, ...props }: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...props}>
      <Inner arrow={arrow}>{children}</Inner>
    </Link>
  );
}
