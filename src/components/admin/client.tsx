"use client";
import { useFormStatus } from "react-dom";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function Submit({ children, variant = "primary", size = "md", className, name, value, confirm: confirmText }: { children: React.ReactNode; variant?: "primary" | "outline" | "ghost" | "accent"; size?: "sm" | "md"; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      name={name}
      value={value}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {pending ? "Секунду…" : children}
    </Button>
  );
}

const LOCALES = ["en", "nl", "de", "fr", "ru"] as const;
type Loc = (typeof LOCALES)[number];

/** Five-language text input: one tab per locale, every value posted as `${name}.${locale}`. */
export function Localized({ name, label, value, multiline, rows = 4, required, hint }: { name: string; label: string; value?: Partial<Record<Loc, string>> | null; multiline?: boolean; rows?: number; required?: boolean; hint?: string }) {
  const [tab, setTab] = useState<Loc>("en");
  const [vals, setVals] = useState<Partial<Record<Loc, string>>>(value ?? {});
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[0.8125rem] font-medium">
          {label}
          {hint && <span className="ml-1.5 font-normal text-ink-mute">{hint}</span>}
        </span>
        <span className="inline-flex rounded-full border border-line bg-chalk p-0.5" role="tablist" aria-label={`${label}: язык`}>
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={tab === l}
              onClick={() => setTab(l)}
              className={cn("rounded-full px-2.5 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] transition-colors", tab === l ? "bg-court-900 text-chalk" : "text-ink-mute hover:text-ink", !vals[l]?.trim() && tab !== l && "opacity-50")}
            >
              {l}
              {l === "en" && required ? "*" : ""}
            </button>
          ))}
        </span>
      </div>
      {LOCALES.map((l) => {
        const common = {
          name: `${name}.${l}`,
          value: vals[l] ?? "",
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setVals((v) => ({ ...v, [l]: e.target.value })),
          className: cn("field", tab !== l && "hidden"),
          required: l === "en" && required,
          placeholder: l === "en" ? undefined : vals.en ? `EN: ${vals.en.slice(0, 80)}` : undefined,
          "aria-label": `${label} (${l.toUpperCase()})`,
        };
        return multiline ? <textarea key={l} rows={rows} {...common} /> : <input key={l} {...common} />;
      })}
      {tab !== "en" && <p className="mt-1 text-xs text-ink-mute">Если оставить пустым, на сайте будет английский текст.</p>}
    </div>
  );
}

/** Auto-submits its form when a select changes (filters). */
export function AutoSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

export function PrintButton() {
  return (
    <Button type="button" size="sm" onClick={() => window.print()}>
      Печать
    </Button>
  );
}
