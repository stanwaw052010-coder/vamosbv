"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronLeft, Info, Pencil, Plus, Sparkles, Store, Trash2, Truck, Zap } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { formatAttrValue } from "@/lib/catalog/attributes";
import { bookStringing, type BookingResult } from "@/app/actions/stringing";
import { recommendTension } from "@/lib/stringing/finder";
import {
  MAX_RACKETS,
  TENSION_MAX,
  TENSION_MIN,
  kgToLbs,
  priceBooking,
  racketName,
  setupSummary,
  type ItemInput,
  type StringOption,
  type StringingPricing,
} from "@/lib/stringing/shared";
import { Button } from "@/components/ui/Button";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { ProductImage } from "@/components/product/ProductImage";
import { Field } from "@/components/checkout/Field";
import { StringFinder } from "./StringFinder";
import { TensionControl } from "./TensionControl";
import { StepNumber } from "./parts";
import { newDraft, OTHER_BRAND as OTHER, type Draft } from "@/lib/stringing/draft";
import { cn } from "@/lib/cn";

const ease = [0.16, 1, 0.3, 1] as const;

export type WizardProps = {
  strings: StringOption[];
  pricing: StringingPricing;
  brands: string[];
  storeAddress: string;
  turnaround: { standard: string; express: string };
  today: string;
  initialItems: Draft[];
  contact: { name: string; email: string; phone: string };
};

const toInput = (x: Draft): ItemInput => ({
  racketBrand: (x.brandChoice === OTHER ? x.otherBrand : x.brandChoice).trim(),
  racketModel: x.racketModel.trim(),
  quantity: x.quantity,
  mode: x.mode,
  mainsId: x.mode === "own" ? null : x.mainsId,
  crossesId: x.mode === "hybrid" ? x.crossesId : null,
  ownString: x.mode === "own" ? (x.ownString ?? "").trim() || null : null,
  tensionMains: x.tensionMains,
  tensionCrosses: x.sameCrosses ? x.tensionMains : x.tensionCrosses,
  unit: x.unit,
  preStretch: x.preStretch,
  overgrip: x.overgrip,
  stencil: x.stencil,
  notes: (x.notes ?? "").trim() || null,
});

type Errors = Record<string, string>;

export function BookingWizard(p: WizardProps) {
  const { d, fmt, money, href, plural, locale } = useI18n();
  const t = d.stringing;
  const router = useRouter();
  const [items, setItems] = useState<Draft[]>(p.initialItems.length ? p.initialItems : [newDraft()]);
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(p.initialItems[0]?.racketModel ? 1 : 0);
  const [reached, setReached] = useState(step);
  const [errors, setErrors] = useState<Errors>({});
  const [finderOpen, setFinderOpen] = useState(false);
  // Hybrid: a chosen string folds into one line so the crosses list comes right after; "Change" opens it again.
  const [reopened, setReopened] = useState<{ mains: boolean; crosses: boolean }>({ mains: false, crosses: false });
  const [material, setMaterial] = useState<string>("all");
  const [express, setExpress] = useState(false);
  const [dropOff, setDropOff] = useState<"store" | "post">(p.pricing.dropOff.inStore ? "store" : "post");
  const [returnMethod, setReturnMethod] = useState<"store" | "post">(p.pricing.dropOff.inStore ? "store" : p.pricing.returnByPost.enabled ? "post" : "store");
  const [address, setAddress] = useState({ fullName: p.contact.name, line1: "", line2: "", postalCode: "", city: "" });
  const [preferredDate, setPreferredDate] = useState("");
  const [contact, setContact] = useState(p.contact);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const it = items[active];
  const byId = useMemo(() => new Map(p.strings.map((s) => [s.id, s])), [p.strings]);
  // Editing a field clears the error shown for it, so a corrected field stops looking wrong.
  const clearErrors = (...keys: string[]) =>
    setErrors((e) => (keys.some((k) => k in e) ? Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k))) : e));
  const ERROR_FOR: Partial<Record<keyof Draft, string[]>> = {
    brandChoice: ["brand"], otherBrand: ["brand"], racketModel: ["model"], mode: ["mains", "crosses", "own"],
    mainsId: ["mains"], crossesId: ["crosses"], ownString: ["own"], tensionMains: ["tension"], tensionCrosses: ["tension"], sameCrosses: ["tension"],
  };
  const upd = (patch: Partial<Draft>) => {
    setItems((xs) => xs.map((x, i) => (i === active ? { ...x, ...patch } : x)));
    clearErrors(...(Object.keys(patch) as (keyof Draft)[]).flatMap((k) => ERROR_FOR[k] ?? []));
  };
  const editAddress = (patch: Partial<typeof address>) => {
    setAddress((a) => ({ ...a, ...patch }));
    clearErrors(...Object.keys(patch));
  };
  const editContact = (patch: Partial<typeof contact>) => {
    setContact((c) => ({ ...c, ...patch }));
    clearErrors(...Object.keys(patch));
  };
  const totalRackets = items.reduce((n, x) => n + x.quantity, 0);

  const quote = useMemo(() => {
    const ready = items.filter((x) => (x.mode === "own" ? true : x.mainsId && (x.mode !== "hybrid" || x.crossesId)));
    if (!ready.length) return null;
    const r = priceBooking({ items: ready.map(toInput), express, returnMethod }, byId, p.pricing);
    return r.ok ? r.quote : null;
  }, [items, express, returnMethod, byId, p.pricing]);

  const materials = useMemo(() => [...new Set(p.strings.map((s) => s.material).filter((m): m is string => !!m))], [p.strings]);
  const shownStrings = material === "all" ? p.strings : p.strings.filter((s) => s.material === material);
  const mains = it.mainsId ? byId.get(it.mainsId) : undefined;
  const suggestion = it.mode !== "own" && mains ? recommendTension(mains.material, { priorities: [], arm: "no" }) : null;

  // ─── Validation ────────────────────────────────────────────────────────────
  function itemErrors(x: Draft, upTo: number): Errors {
    const e: Errors = {};
    if (upTo >= 0) {
      if (!x.brandChoice || (x.brandChoice === OTHER && !x.otherBrand.trim())) e.brand = t.errBrand;
      if (!x.racketModel.trim()) e.model = t.errModel;
    }
    if (upTo >= 1) {
      if (x.mode !== "own" && !x.mainsId) e.mains = t.errString;
      if (x.mode === "hybrid" && !x.crossesId) e.crosses = t.errString;
      if (x.mode === "own" && !(x.ownString ?? "").trim()) e.own = t.errOwnString;
      const sel = [x.mainsId, x.mode === "hybrid" ? x.crossesId : null].map((id) => (id ? byId.get(id) : undefined));
      if (x.mode !== "own" && sel.some((s) => s && !s.available)) e.mains = t.errUnavailable;
    }
    if (upTo >= 2) {
      const bad = (v: number) => !(v >= TENSION_MIN && v <= TENSION_MAX);
      if (bad(x.tensionMains) || (!x.sameCrosses && bad(x.tensionCrosses))) e.tension = fmt(t.errTension, { min: TENSION_MIN, max: TENSION_MAX });
    }
    return e;
  }

  function stepErrors(s: number): Errors {
    if (s <= 2) return itemErrors(it, s);
    const e: Errors = {};
    if (s === 3) {
      if (returnMethod === "post") {
        if (address.fullName.trim().length < 2) e.fullName = d.checkout.errors.fullName;
        if (address.line1.trim().length < 3) e.line1 = d.checkout.errors.line1;
        if (!/^\d{4}$/.test(address.postalCode.trim())) e.postalCode = d.checkout.errors.postalCode;
        if (address.city.trim().length < 2) e.city = d.checkout.errors.city;
      }
    }
    if (s === 4) {
      if (contact.name.trim().length < 2) e.name = d.checkout.errors.fullName;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) e.email = d.checkout.errors.email;
      if (!/^[+\d][\d\s()./-]{5,}$/.test(contact.phone.trim())) e.phone = d.checkout.errors.phone;
      if (!terms) e.terms = d.checkout.termsRequired;
    }
    return e;
  }

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function go(next: number) {
    if (next > step) {
      for (let s = step; s < next; s++) {
        const e = stepErrors(s);
        if (Object.keys(e).length) {
          setErrors(e);
          setStep(s);
          return;
        }
      }
      // Leaving the racket part: every racket must be complete.
      if (step <= 2 && next >= 3) {
        const bad = items.findIndex((x) => Object.keys(itemErrors(x, 2)).length);
        if (bad >= 0) {
          setActive(bad);
          setErrors(itemErrors(items[bad], 2));
          setStep(Object.keys(itemErrors(items[bad], 0)).length ? 0 : Object.keys(itemErrors(items[bad], 1)).length ? 1 : 2);
          return;
        }
      }
    }
    setErrors({});
    setStep(next);
    setReached((r) => Math.max(r, next));
    scrollTop();
  }

  function addRacket() {
    const e = itemErrors(it, 2);
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    if (totalRackets >= MAX_RACKETS) {
      setErrors({ rackets: fmt(t.errRackets, { max: MAX_RACKETS }) });
      return;
    }
    setItems((xs) => [...xs, newDraft({ ...it, racketModel: "", quantity: 1, notes: null })]);
    setActive(items.length);
    setErrors({});
    setStep(0);
    scrollTop();
  }

  function removeRacket(i: number) {
    setItems((xs) => xs.filter((_, j) => j !== i));
    setActive((a) => (a >= i ? Math.max(0, a - 1) : a));
  }

  function submit() {
    for (let s = 0; s <= 4; s++) {
      if (s <= 2) {
        const bad = items.findIndex((x) => Object.keys(itemErrors(x, s)).length);
        if (bad >= 0) {
          setActive(bad);
          setErrors(itemErrors(items[bad], s));
          setStep(s);
          return;
        }
        continue;
      }
      const e = stepErrors(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setServerError(null);
    const payload = {
      items: items.map(toInput),
      express,
      dropOff,
      returnMethod,
      returnAddress: returnMethod === "post" ? { ...address, country: "BE" } : null,
      preferredDate: preferredDate || null,
      name: contact.name.trim(),
      email: contact.email.trim(),
      phone: contact.phone.trim(),
      notes: notes.trim() || null,
      terms: true,
    };
    start(async () => {
      let res: BookingResult;
      try {
        res = await bookStringing(JSON.stringify(payload), locale, honeypot.current?.value ?? "");
      } catch {
        setServerError(t.errGeneric);
        return;
      }
      if (res.ok) {
        router.push(`${href(`/stringing/job/${res.number}`)}?t=${encodeURIComponent(res.token)}&new=1`);
        return;
      }
      const map: Record<string, string> = {
        disabled: t.errDisabled,
        dropoff: t.errDropoff,
        string: t.errString,
        unavailable: t.errUnavailable,
        option: t.errOption,
        rackets: fmt(t.errRackets, { max: MAX_RACKETS }),
        tooMany: t.errTooMany,
      };
      setServerError(map[res.error] ?? t.errGeneric);
    });
  }

  const steps = [t.stepRacket, t.stepString, t.stepTension, t.stepDelivery, t.stepDetails];
  const radio = (on: boolean) => cn("flex cursor-pointer items-start gap-4 rounded-[10px] border px-4 py-4 transition-colors", on ? "border-court-900 bg-court-100/40" : "border-line-strong bg-paper hover:border-ink");
  const dot = (on: boolean) => <span className={cn("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-court-900 bg-court-900" : "border-line-strong")}>{on && <span className="h-2 w-2 rounded-full bg-optic" />}</span>;
  const nav = (last?: boolean) => (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
      {step > 0 ? (
        <button type="button" onClick={() => go(step - 1)} className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft hover:text-ink">
          <ChevronLeft className="h-4 w-4" /> {d.common.back}
        </button>
      ) : (
        <span />
      )}
      {last ? (
        <Button type="button" size="lg" onClick={submit} disabled={pending} arrow={!pending}>
          {pending ? t.submitting : t.submit}
        </Button>
      ) : (
        <Button type="button" size="lg" onClick={() => go(step + 1)} arrow>
          {d.common.next}
        </Button>
      )}
    </div>
  );

  const stringPicker = (which: "mains" | "crosses") => {
    const selected = which === "mains" ? it.mainsId : it.crossesId;
    return (
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {shownStrings.map((s) => {
          const on = selected === s.id;
          return (
            <li key={s.id}>
              <label className={cn(radio(on), "items-center py-3", !s.available && "opacity-60")}>
                <input type="radio" name={`str-${which}-${active}`} className="sr-only" checked={on} disabled={!s.available} onChange={() => {
                    upd(which === "mains" ? { mainsId: s.id } : { crossesId: s.id });
                    setReopened((r) => ({ ...r, [which]: false }));
                  }} />
                <span className="relative block aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-[4px] bg-sand/60">{s.image && <ProductImage src={s.image} alt="" sizes="48px" />}</span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium leading-snug">{s.name}</span>
                  <span className="block truncate text-ink-mute">{[s.material && formatAttrValue("material", s.material, locale), s.gauge && `${s.gauge} mm`, s.colorFamily && formatAttrValue("colorFamily", s.colorFamily, locale)].filter(Boolean).join(" · ")}</span>
                  {!s.available && <span className="block text-clay">{t.unavailable}</span>}
                </span>
                <span className={cn("shrink-0 text-right text-sm font-medium tabular", s.priceOnRequest && "max-w-[6.5rem] text-xs leading-snug text-court-700")}>{s.priceOnRequest ? t.perRacketOnRequest : money(s.price)}</span>
                {on && <Check className="h-4 w-4 shrink-0 text-court-700" strokeWidth={2.4} />}
              </label>
            </li>
          );
        })}
      </ul>
    );
  };

  const summary = (
    <div className="rounded-[12px] border border-line bg-paper p-5 sm:p-6">
      <p className="t-eyebrow text-ink-mute">{t.summary}</p>
      <ul className="mt-4 divide-y divide-line">
        {items.map((x, i) => {
          const q = quote?.items[items.slice(0, i + 1).filter((y) => (y.mode === "own" ? true : y.mainsId && (y.mode !== "hybrid" || y.crossesId))).length - 1];
          const ready = x.mode === "own" || (x.mainsId && (x.mode !== "hybrid" || x.crossesId));
          const brand = x.brandChoice === OTHER ? x.otherBrand : x.brandChoice;
          return (
            <li key={i} className="py-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-medium">
                    {x.quantity > 1 && `${x.quantity} × `}
                    {racketName(brand, x.racketModel) || fmt(t.racketN, { n: i + 1 })}
                  </span>
                  {ready && q && <span className="block text-ink-mute">{setupSummary({ ...q }, t.modeOwn, t.modeAdvice)}</span>}
                </span>
                {ready && q && <span className="shrink-0 tabular">{money(q.unitPrice * q.quantity)}</span>}
              </div>
              {ready && q && (
                <ul className="mt-1.5 space-y-0.5 text-xs text-ink-mute">
                  {q.lines.map((l, j) => (
                    <li key={j} className="flex justify-between gap-3">
                      <span>{{ labour: t.labourLine, string: t.stringLine, overgrip: t.overgripLine, stencil: t.stencilLine, express: t.expressLine }[l.kind]}</span>
                      <span className="tabular">{l.onRequest ? t.onRequest : money(l.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        {quote && quote.returnShipping > 0 && (
          <li className="flex justify-between py-3 text-sm">
            <span>{t.returnLine}</span>
            <span className="tabular">{money(quote.returnShipping)}</span>
          </li>
        )}
      </ul>
      <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4">
        <span className="font-medium">{t.total}</span>
        <span className="text-xl font-semibold tabular">{quote ? money(quote.total) : "—"}</span>
      </div>
      <p className="mt-1 text-xs text-ink-mute">{plural(totalRackets, t.racketsCount)}</p>
      {quote?.stringOnRequest && <p className="mt-2 text-xs font-medium text-court-700">{t.plusStringNote}</p>}
      <p className="mt-4 flex gap-2 rounded-[8px] bg-court-100/60 px-3 py-2.5 text-xs leading-relaxed text-court-900">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t.payNote}
      </p>
      {!p.pricing.confirmed && <p className="mt-2 text-xs text-ink-mute">{t.pricesPending}</p>}
    </div>
  );

  return (
    <div ref={top} className="grid scroll-mt-28 gap-10 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        {/* Stepper */}
        <ol className="scrollbar-none -mx-[var(--gutter)] flex gap-1 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:px-0">
          {steps.map((label, i) => {
            const can = i <= reached;
            return (
              <li key={label} className="shrink-0">
                <button
                  type="button"
                  disabled={!can}
                  onClick={() => (i < step ? go(i) : i > step && can ? go(i) : undefined)}
                  aria-current={i === step ? "step" : undefined}
                  className={cn("flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm transition-colors", i === step ? "bg-court-900 text-chalk" : can ? "hover:bg-ink/[0.05]" : "text-ink-mute")}
                >
                  <StepNumber n={i + 1} active={i === step} done={i < step || (i < reached && i !== step)} />
                  <span className={cn(i !== step && "hidden sm:inline")}>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Rackets in this booking */}
        {items.length > 1 && step <= 2 && (
          <div className="mt-6 flex flex-wrap gap-2" aria-label={t.yourRackets}>
            {items.map((x, i) => {
              const brand = x.brandChoice === OTHER ? x.otherBrand : x.brandChoice;
              return (
                <span key={i} className={cn("inline-flex items-center gap-1 rounded-full border py-1 pl-3.5 pr-1 text-sm", i === active ? "border-court-900 bg-court-900 text-chalk" : "border-line-strong")}>
                  <button type="button" onClick={() => { setActive(i); setErrors({}); }} className="inline-flex items-center gap-1.5">
                    {i !== active && <Pencil className="h-3 w-3" />}
                    {fmt(t.racketN, { n: i + 1 })}
                    {brand && <span className="opacity-70">· {racketName(brand, x.racketModel)}</span>}
                  </button>
                  <button type="button" onClick={() => removeRacket(i)} className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-ink/10" aria-label={`${d.common.remove} ${fmt(t.racketN, { n: i + 1 })}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={`${step}-${active}`} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.35, ease }} className="mt-8">
            {step === 0 && (
              <div>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">{items.length > 1 ? fmt(t.racketN, { n: active + 1 }) : t.stepRacket}</h2>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Field label={t.racketBrand} htmlFor="sb-brand" error={errors.brand}>
                    <select id="sb-brand" className="field" value={it.brandChoice} aria-invalid={!!errors.brand} onChange={(e) => upd({ brandChoice: e.target.value })}>
                      <option value="">{t.chooseBrand}</option>
                      {p.brands.map((b) => <option key={b} value={b}>{b}</option>)}
                      <option value={OTHER}>{t.otherBrand}</option>
                    </select>
                  </Field>
                  {it.brandChoice === OTHER ? (
                    <Field label={t.otherBrandName} htmlFor="sb-other" error={errors.brand}>
                      <input id="sb-other" className="field" value={it.otherBrand} maxLength={40} onChange={(e) => upd({ otherBrand: e.target.value })} />
                    </Field>
                  ) : (
                    <span className="hidden sm:block" />
                  )}
                  <Field label={t.racketModel} htmlFor="sb-model" hint={t.racketModelHint} error={errors.model} className="sm:col-span-2">
                    <input id="sb-model" className="field" value={it.racketModel} maxLength={80} aria-invalid={!!errors.model} onChange={(e) => upd({ racketModel: e.target.value })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <p className="mb-1.5 text-sm font-medium">{t.quantity}</p>
                    <div className="flex items-center gap-4">
                      <QtyStepper value={it.quantity} max={Math.max(1, MAX_RACKETS - (totalRackets - it.quantity))} onChange={(q) => upd({ quantity: q })} />
                      <span className="text-sm text-ink-mute">{t.quantityHint}</span>
                    </div>
                  </div>
                </div>
                {nav()}
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">{t.stepString}</h2>
                <div role="radiogroup" aria-label={t.stepString} className="mt-6 grid gap-2.5 sm:grid-cols-3">
                  {(["catalog", "hybrid", "own"] as const).map((m) => {
                    const on = it.mode === m;
                    return (
                      <label key={m} className={radio(on)}>
                        <input type="radio" className="sr-only" name={`mode-${active}`} checked={on} onChange={() => upd(m === "hybrid" && it.mode !== "hybrid" ? { mode: m, sameCrosses: false, tensionCrosses: it.tensionMains } : { mode: m })} />
                        {dot(on)}
                        <span className="text-sm">
                          <span className="block font-medium">{{ catalog: t.modeCatalog, hybrid: t.modeHybrid, own: t.modeOwn }[m]}</span>
                          <span className="mt-0.5 block text-ink-mute">{{ catalog: t.modeCatalogText, hybrid: t.modeHybridText, own: t.modeOwnText }[m]}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                {it.mode === "own" ? (
                  <Field label={t.ownString} htmlFor="sb-own" hint={t.ownStringHint} error={errors.own} className="mt-8">
                    <input id="sb-own" className="field" value={it.ownString ?? ""} maxLength={120} aria-invalid={!!errors.own} onChange={(e) => upd({ ownString: e.target.value })} />
                  </Field>
                ) : (
                  <div className="mt-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                        {["all", ...materials].map((m) => (
                          <button key={m} type="button" onClick={() => setMaterial(m)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors", material === m ? "bg-court-900 text-chalk" : "bg-sand/70 hover:bg-sand")}>
                            {m === "all" ? t.filterAll : formatAttrValue("material", m, locale)}
                          </button>
                        ))}
                      </div>
                      {it.mode === "catalog" && (
                        <button type="button" onClick={() => setFinderOpen((o) => !o)} className="inline-flex items-center gap-1.5 rounded-full bg-optic px-4 py-2 text-sm font-medium text-court-950 hover:bg-optic-deep">
                          <Sparkles className="h-4 w-4" /> {finderOpen ? t.hideHelp : t.helpChoose}
                        </button>
                      )}
                    </div>
                    <AnimatePresence initial={false}>
                      {finderOpen && it.mode === "catalog" && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
                          <div className="mt-5 rounded-[12px] border border-court-300 bg-court-100/40 p-5 sm:p-6">
                            <StringFinder
                              compact
                              options={p.strings}
                              onUse={(o, kg) => {
                                upd({ mainsId: o.id, tensionMains: kg, tensionCrosses: kg });
                                setFinderOpen(false);
                                setMaterial("all");
                                setErrors({});
                              }}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {p.strings.length === 0 ? (
                      <p className="mt-6 text-sm text-ink-mute">{d.finder.noStrings}</p>
                    ) : it.mode === "catalog" ? (
                      <div className="mt-6">
                        {errors.mains && <p role="alert" className="mb-3 text-[0.8125rem] text-clay">{errors.mains}</p>}
                        {stringPicker("mains")}
                      </div>
                    ) : (
                      <div className="mt-6 space-y-8">
                        <p className="text-sm text-ink-mute">{t.hybridHint}</p>
                        {(["mains", "crosses"] as const).map((which) => {
                          const id = which === "mains" ? it.mainsId : it.crossesId;
                          const chosen = id ? byId.get(id) : undefined;
                          return (
                            <div key={which}>
                              <p className="mb-3 text-sm font-medium">{which === "mains" ? t.chooseMains : t.chooseCrosses}</p>
                              {errors[which] && <p role="alert" className="mb-3 text-[0.8125rem] text-clay">{errors[which]}</p>}
                              {chosen && !reopened[which] ? (
                                <div className="flex items-center gap-4 rounded-[10px] border border-court-900 bg-court-100/40 px-4 py-3">
                                  <span className="relative block aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-[4px] bg-sand/60">{chosen.image && <ProductImage src={chosen.image} alt="" sizes="48px" />}</span>
                                  <span className="min-w-0 flex-1 text-sm">
                                    <span className="block text-xs text-court-700">{t.chosen}</span>
                                    <span className="block font-medium leading-snug">{chosen.name}</span>
                                    <span className="block truncate text-ink-mute">{[chosen.material && formatAttrValue("material", chosen.material, locale), chosen.gauge && `${chosen.gauge} mm`].filter(Boolean).join(" · ")}</span>
                                  </span>
                                  <button type="button" onClick={() => setReopened((r) => ({ ...r, [which]: true }))} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-sm font-medium hover:border-ink">
                                    <Pencil className="h-3.5 w-3.5" /> {d.common.edit}
                                  </button>
                                </div>
                              ) : (
                                stringPicker(which)
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                {nav()}
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h2 className="text-2xl font-medium tracking-[-0.02em]">{t.stepTension}</h2>
                  <div role="radiogroup" aria-label={t.unit} className="inline-flex rounded-full bg-sand/70 p-1">
                    {(["kg", "lbs"] as const).map((u) => (
                      <button key={u} type="button" role="radio" aria-checked={it.unit === u} onClick={() => upd({ unit: u })} className={cn("rounded-full px-4 py-1.5 text-sm font-medium transition-colors", it.unit === u ? "bg-court-900 text-chalk" : "text-ink-soft")}>
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink-mute">{t.tensionHint}</p>
                {suggestion && (
                  <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-optic-soft px-4 py-2 text-sm text-court-900">
                    <Sparkles className="h-4 w-4" />
                    {fmt(t.suggested, { range: it.unit === "kg" ? `${suggestion.min}–${suggestion.max} kg` : `${Math.round(kgToLbs(suggestion.min))}–${Math.round(kgToLbs(suggestion.max))} lbs` })}
                  </p>
                )}
                <div className="mt-6 grid gap-8 sm:grid-cols-2">
                  <TensionControl id="sb-tm" label={it.sameCrosses ? t.tension : t.mains} kg={it.tensionMains} unit={it.unit} invalid={!!errors.tension} presets={t.tensionPresets} onChange={(kg) => upd({ tensionMains: kg })} />
                  {!it.sameCrosses && <TensionControl id="sb-tc" label={t.crosses} kg={it.tensionCrosses} unit={it.unit} invalid={!!errors.tension} presets={t.tensionPresets} onChange={(kg) => upd({ tensionCrosses: kg })} />}
                </div>
                {errors.tension && <p role="alert" className="mt-3 text-[0.8125rem] text-clay">{errors.tension}</p>}
                <label className="mt-6 flex items-center gap-2.5 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-court-900" checked={it.sameCrosses} onChange={(e) => upd({ sameCrosses: e.target.checked, tensionCrosses: it.tensionMains })} />
                  {t.sameForCrosses}
                </label>

                <fieldset className="mt-10">
                  <legend className="mb-3 font-medium">{t.extras}</legend>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        ["preStretch", t.preStretch, t.preStretchHint, null],
                        p.pricing.overgrip.enabled ? ["overgrip", t.overgripExtra, null, p.pricing.overgrip.price] : null,
                        p.pricing.stencil.enabled ? ["stencil", t.stencilExtra, null, p.pricing.stencil.price] : null,
                      ] as ([keyof Draft & ("preStretch" | "overgrip" | "stencil"), string, string | null, number | null] | null)[]
                    )
                      .filter((x) => !!x)
                      .map((x) => {
                        const [k, label, hint, price] = x!;
                        const on = it[k];
                        return (
                          <label key={k} className={radio(on)}>
                            <input type="checkbox" className="sr-only" checked={on} onChange={(e) => upd({ [k]: e.target.checked } as Partial<Draft>)} />
                            <span className={cn("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border", on ? "border-court-900 bg-court-900" : "border-line-strong")}>{on && <Check className="h-3.5 w-3.5 text-optic" strokeWidth={3} />}</span>
                            <span className="text-sm">
                              <span className="block font-medium">{label}</span>
                              {hint && <span className="mt-0.5 block text-ink-mute">{hint}</span>}
                              {price != null && <span className="mt-0.5 block text-ink-mute tabular">+ {money(price)}</span>}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </fieldset>
                <Field label={t.notesForStringer} htmlFor="sb-notes" hint={t.notesHint} optional={d.common.optional} className="mt-8">
                  <textarea id="sb-notes" className="field min-h-24" maxLength={500} value={it.notes ?? ""} onChange={(e) => upd({ notes: e.target.value })} />
                </Field>

                <div className="mt-8 rounded-[10px] border border-dashed border-line-strong p-4">
                  <button type="button" onClick={addRacket} className="inline-flex items-center gap-2 text-sm font-medium text-court-700 hover:text-court-900">
                    <Plus className="h-4 w-4" /> {t.addRacket}
                  </button>
                  {errors.rackets && <p role="alert" className="mt-2 text-[0.8125rem] text-clay">{errors.rackets}</p>}
                </div>
                {nav()}
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">{t.stepDelivery}</h2>
                <fieldset className="mt-6">
                  <legend className="mb-3 font-medium">{t.dropOffTitle}</legend>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {p.pricing.dropOff.inStore && (
                      <label className={radio(dropOff === "store")}>
                        <input type="radio" name="dropoff" className="sr-only" checked={dropOff === "store"} onChange={() => setDropOff("store")} />
                        {dot(dropOff === "store")}
                        <Store className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                        <span className="text-sm">
                          <span className="block font-medium">{t.dropOffStore}</span>
                          <span className="mt-0.5 block text-ink-mute">{p.storeAddress ? fmt(t.dropOffStoreAt, { address: p.storeAddress }) : t.dropOffStoreTbc}</span>
                        </span>
                      </label>
                    )}
                    {p.pricing.dropOff.byPost && (
                      <label className={radio(dropOff === "post")}>
                        <input type="radio" name="dropoff" className="sr-only" checked={dropOff === "post"} onChange={() => setDropOff("post")} />
                        {dot(dropOff === "post")}
                        <Truck className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                        <span className="text-sm">
                          <span className="block font-medium">{t.dropOffPost}</span>
                          <span className="mt-0.5 block text-ink-mute">{t.dropOffPostText}</span>
                        </span>
                      </label>
                    )}
                  </div>
                </fieldset>

                <fieldset className="mt-8">
                  <legend className="mb-3 font-medium">{t.returnTitle}</legend>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className={radio(returnMethod === "store")}>
                      <input type="radio" name="return" className="sr-only" checked={returnMethod === "store"} onChange={() => setReturnMethod("store")} />
                      {dot(returnMethod === "store")}
                      <Store className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                      <span className="text-sm font-medium">{t.returnStore}</span>
                    </label>
                    {p.pricing.returnByPost.enabled && (
                      <label className={radio(returnMethod === "post")}>
                        <input type="radio" name="return" className="sr-only" checked={returnMethod === "post"} onChange={() => setReturnMethod("post")} />
                        {dot(returnMethod === "post")}
                        <Truck className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                        <span className="flex-1 text-sm">
                          <span className="block font-medium">{t.returnPost}</span>
                          <span className="mt-0.5 block text-ink-mute">{t.returnBelgiumOnly}</span>
                        </span>
                        <span className="text-sm font-medium tabular">{money(p.pricing.returnByPost.price)}</span>
                      </label>
                    )}
                  </div>
                  <AnimatePresence initial={false}>
                    {returnMethod === "post" && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease }} className="overflow-hidden">
                        <div className="grid gap-5 pt-6 sm:grid-cols-6">
                          <p className="text-sm font-medium sm:col-span-6">{t.returnAddressTitle}</p>
                          <Field label={d.checkout.fullName} htmlFor="ra-name" error={errors.fullName} className="sm:col-span-6">
                            <input id="ra-name" className="field" autoComplete="name" value={address.fullName} aria-invalid={!!errors.fullName} onChange={(e) => editAddress({ fullName: e.target.value })} />
                          </Field>
                          <Field label={d.checkout.address1} htmlFor="ra-line1" error={errors.line1} className="sm:col-span-4">
                            <input id="ra-line1" className="field" autoComplete="address-line1" value={address.line1} aria-invalid={!!errors.line1} onChange={(e) => editAddress({ line1: e.target.value })} />
                          </Field>
                          <Field label={d.checkout.address2} htmlFor="ra-line2" optional={d.common.optional} className="sm:col-span-2">
                            <input id="ra-line2" className="field" autoComplete="address-line2" value={address.line2} onChange={(e) => editAddress({ line2: e.target.value })} />
                          </Field>
                          <Field label={d.checkout.postalCode} htmlFor="ra-pc" error={errors.postalCode} className="sm:col-span-2">
                            <input id="ra-pc" className="field" inputMode="numeric" autoComplete="postal-code" maxLength={4} value={address.postalCode} aria-invalid={!!errors.postalCode} onChange={(e) => editAddress({ postalCode: e.target.value })} />
                          </Field>
                          <Field label={d.checkout.city} htmlFor="ra-city" error={errors.city} className="sm:col-span-4">
                            <input id="ra-city" className="field" autoComplete="address-level2" value={address.city} aria-invalid={!!errors.city} onChange={(e) => editAddress({ city: e.target.value })} />
                          </Field>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </fieldset>

                <fieldset className="mt-8">
                  <legend className="mb-3 font-medium">{t.timing}</legend>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className={radio(!express)}>
                      <input type="radio" name="timing" className="sr-only" checked={!express} onChange={() => setExpress(false)} />
                      {dot(!express)}
                      <span className="text-sm">
                        <span className="block font-medium">{t.standard}</span>
                        {p.turnaround.standard && <span className="mt-0.5 block text-ink-mute">{p.turnaround.standard}</span>}
                      </span>
                    </label>
                    {p.pricing.express.enabled && (
                      <label className={radio(express)}>
                        <input type="radio" name="timing" className="sr-only" checked={express} onChange={() => setExpress(true)} />
                        {dot(express)}
                        <Zap className="h-5 w-5 shrink-0 text-court-600" strokeWidth={1.5} />
                        <span className="flex-1 text-sm">
                          <span className="block font-medium">{t.expressOption}</span>
                          {p.turnaround.express && <span className="mt-0.5 block text-ink-mute">{p.turnaround.express}</span>}
                        </span>
                        <span className="text-sm font-medium tabular">+ {money(p.pricing.express.price)}<span className="block text-xs font-normal text-ink-mute">{t.perRacket}</span></span>
                      </label>
                    )}
                  </div>
                </fieldset>
                <Field label={t.preferredDate} htmlFor="sb-date" optional={d.common.optional} className="mt-8 max-w-xs">
                  <input id="sb-date" type="date" className="field" min={p.today} value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
                </Field>
                {nav()}
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="text-2xl font-medium tracking-[-0.02em]">{t.stepDetails}</h2>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Field label={d.checkout.fullName} htmlFor="sb-name" error={errors.name} className="sm:col-span-2">
                    <input id="sb-name" className="field" autoComplete="name" value={contact.name} aria-invalid={!!errors.name} onChange={(e) => editContact({ name: e.target.value })} />
                  </Field>
                  <Field label={d.checkout.email} htmlFor="sb-email" error={errors.email}>
                    <input id="sb-email" type="email" className="field" autoComplete="email" value={contact.email} aria-invalid={!!errors.email} onChange={(e) => editContact({ email: e.target.value })} />
                  </Field>
                  <Field label={d.checkout.phone} htmlFor="sb-phone" error={errors.phone}>
                    <input id="sb-phone" type="tel" className="field" autoComplete="tel" value={contact.phone} aria-invalid={!!errors.phone} onChange={(e) => editContact({ phone: e.target.value })} />
                  </Field>
                  <Field label={t.generalNotes} htmlFor="sb-gnotes" optional={d.common.optional} className="sm:col-span-2">
                    <textarea id="sb-gnotes" className="field min-h-24" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </Field>
                </div>
                {/* Honeypot: hidden from people, tempting for bots. */}
                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    Website <input ref={honeypot} tabIndex={-1} autoComplete="off" name="website" />
                  </label>
                </div>
                <label className="mt-6 flex items-start gap-2.5 text-sm">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-court-900" checked={terms} onChange={(e) => { setTerms(e.target.checked); clearErrors("terms"); }} aria-invalid={!!errors.terms} />
                  <span>
                    {d.checkout.terms}{" "}
                    <Link href={href("/legal/terms")} target="_blank" className="underline underline-offset-2">{d.footer.terms}</Link> ·{" "}
                    <Link href={href("/legal/privacy")} target="_blank" className="underline underline-offset-2">{d.footer.privacy}</Link>
                  </span>
                </label>
                {errors.terms && <p role="alert" className="mt-1.5 text-[0.8125rem] text-clay">{errors.terms}</p>}
                {serverError && <p role="alert" className="mt-6 rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">{serverError}</p>}
                <div className="mt-8 lg:hidden">{summary}</div>
                {nav(true)}
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-28">{summary}</div>
      </aside>

      {/* Mobile total bar */}
      {quote && step < 4 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/[0.97] px-[var(--gutter)] py-3 lg:hidden">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-ink-soft">
              {t.total} · {plural(totalRackets, t.racketsCount)}
            </span>
            <span className="text-base font-semibold tabular">{money(quote.total)}{quote.stringOnRequest && " +"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
