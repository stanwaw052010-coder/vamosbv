import { cn } from "@/lib/cn";

export function Field({ label, error, hint, optional, className, children, htmlFor }: { label: string; error?: string; hint?: string; optional?: string; className?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className={cn("block", className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label} {optional && <span className="font-normal text-ink-mute">({optional})</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-[0.8125rem] text-clay" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[0.8125rem] text-ink-mute">{hint}</p>
      ) : null}
    </div>
  );
}
