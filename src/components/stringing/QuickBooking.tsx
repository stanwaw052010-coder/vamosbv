"use client";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, History, Loader2, MapPin, Pencil, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { useUI } from "@/lib/store/client";
import { quickBook, quickBookingInfo, type QuickInfo, type QuickResult } from "@/app/actions/quick-stringing";
import { MAX_RACKETS } from "@/lib/stringing/shared";
import { Button, ButtonLink } from "@/components/ui/Button";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { Field } from "@/components/checkout/Field";
import { cn } from "@/lib/cn";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d][\d\s()./-]+$/;
type Contact = QuickInfo["contact"];
const validContact = (c: Contact) => c.name.trim().length >= 2 && EMAIL.test(c.email.trim()) && PHONE.test(c.phone.trim()) && c.phone.trim().length >= 6;

/** "… {terms} … {privacy} …" with the placeholders as links. */
function withLinks(text: string, links: Record<string, React.ReactNode>) {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = part.match(/^\{(\w+)\}$/)?.[1];
    return <Fragment key={i}>{key && key in links ? links[key] : part}</Fragment>;
  });
}

/**
 * Book a restring in two clicks: open, then "Book". A signed-in customer can repeat their last booking;
 * everyone else leaves a short request and agrees the string and tension with the stringer.
 */
export function QuickBooking() {
  const { d, fmt, money, href, locale } = useI18n();
  const q = d.quick;
  const t = d.stringing;
  const open = useUI((s) => s.quickBookOpen);
  const setOpen = useUI((s) => s.setQuickBookOpen);
  const [info, setInfo] = useState<QuickInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<"repeat" | "request">("request");
  const [racket, setRacket] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [contact, setContact] = useState<Contact>({ name: "", email: "", phone: "" });
  const [editContact, setEditContact] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<keyof Contact, string>>>({});
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<Extract<QuickResult, { ok: true }> | null>(null);
  const [pending, start] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);

  // Fresh details on every opening: the signed-in customer, their last booking, the shop's prices.
  useEffect(() => {
    if (!open) return;
    let live = true;
    setFailed(false);
    setServerError("");
    quickBookingInfo(locale)
      .then((i) => {
        if (!live) return;
        setInfo(i);
        setKind(i.last ? "repeat" : "request");
        setContact((c) => (c.name || c.email || c.phone ? c : i.contact));
        setEditContact((e) => (done ? e : !validContact(i.contact)));
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, locale]);

  // A finished booking starts over next time.
  useEffect(() => {
    if (open || !done) return;
    const id = setTimeout(() => {
      setDone(null);
      setRacket("");
      setQuantity(1);
      setNotes("");
    }, 400);
    return () => clearTimeout(id);
  }, [open, done]);

  const close = () => setOpen(false);
  const edit = (patch: Partial<Contact>) => {
    setContact((c) => ({ ...c, ...patch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(patch) as (keyof Contact)[]) delete n[k];
      return n;
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!info || pending) return;
    const c = { name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim() };
    const errs: typeof errors = {};
    if (c.name.length < 2) errs.name = d.checkout.errors.fullName;
    if (!PHONE.test(c.phone) || c.phone.length < 6) errs.phone = d.checkout.errors.phone;
    if (!EMAIL.test(c.email)) errs.email = d.checkout.errors.email;
    setErrors(errs);
    if (Object.keys(errs).length) {
      setEditContact(true);
      return;
    }
    setServerError("");
    const booking = kind === "repeat" && info.last ? { kind, from: info.last.number } : { kind: "request" as const, racket: racket.trim(), quantity };
    start(async () => {
      let res: QuickResult;
      try {
        res = await quickBook(JSON.stringify({ booking, notes: notes.trim(), ...c }), locale, honeypot.current?.value ?? "");
      } catch {
        setServerError(q.errGeneric);
        return;
      }
      if (res.ok) return setDone(res);
      if (res.error === "invalid" && res.fields?.some((f) => f === "name" || f === "email" || f === "phone")) {
        setEditContact(true);
        setErrors({
          ...(res.fields.includes("name") && { name: d.checkout.errors.fullName }),
          ...(res.fields.includes("phone") && { phone: d.checkout.errors.phone }),
          ...(res.fields.includes("email") && { email: d.checkout.errors.email }),
        });
        return setServerError(q.errInvalid);
      }
      if (res.error === "unavailable" && kind === "repeat") setKind("request");
      setServerError(
        { invalid: q.errGeneric, disabled: t.disabledText, dropoff: q.storeOnly, unavailable: kind === "repeat" ? q.errUnavailable : q.errGeneric, tooMany: q.errTooMany }[res.error],
      );
    });
  };

  const where = info?.address ? fmt(t.dropOffStoreAt, { address: info.address }) : t.dropOffStoreTbc;
  const fullLink = (
    <p className="mt-5 text-center text-sm text-ink-mute">
      <Link href={href("/stringing/book")} onClick={close} className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
        {q.full}
      </Link>{" "}
      — {q.fullHint}
    </p>
  );
  const option = (on: boolean) =>
    cn(
      "relative flex cursor-pointer gap-3 rounded-[12px] border p-4 text-left transition-[border-color,background,box-shadow] duration-300",
      on ? "border-court-700 bg-paper shadow-[0_0_0_1px_var(--color-court-700)]" : "border-line-strong hover:border-ink-soft",
    );
  const dot = (on: boolean) => (
    <span className={cn("mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors", on ? "border-court-900 bg-court-900" : "border-line-strong bg-paper")}>
      {on && <span className="h-1.5 w-1.5 rounded-full bg-optic" />}
    </span>
  );

  let body: React.ReactNode;
  if (done) {
    body = (
      <div className="px-6 pb-7 pt-2 text-center sm:px-8">
        <span className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-optic text-court-950">
          <Check className="h-7 w-7" strokeWidth={2} />
        </span>
        <p className="text-xl font-medium tracking-[-0.02em]">{fmt(q.doneTitle, { number: done.number })}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">{fmt(q.doneText, { email: done.email })}</p>
        <p className="mx-auto mt-4 flex max-w-sm items-start justify-center gap-2 text-left text-sm text-ink-soft">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-court-600" strokeWidth={1.6} />
          {where}
        </p>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <ButtonLink href={`${href(`/stringing/job/${done.number}`)}?t=${done.token}`} onClick={close} arrow>
            {q.status}
          </ButtonLink>
          <Button variant="outline" onClick={close}>
            {d.common.close}
          </Button>
        </div>
      </div>
    );
  } else if (failed) {
    body = (
      <div className="px-6 pb-7 sm:px-8">
        <p className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">{q.errGeneric}</p>
        {fullLink}
      </div>
    );
  } else if (!info) {
    body = (
      <div className="flex items-center justify-center gap-2 px-6 pb-12 pt-8 text-sm text-ink-mute" role="status">
        <Loader2 className="h-4 w-4 animate-spin" /> {d.common.loading}
      </div>
    );
  } else if (!info.enabled || !info.inStore) {
    body = (
      <div className="px-6 pb-7 sm:px-8">
        <p className="text-sm text-ink-soft">{info.enabled ? q.storeOnly : t.disabledText}</p>
        {info.enabled ? (
          <ButtonLink href={href("/stringing/book")} onClick={close} className="mt-5 w-full" arrow>
            {q.full}
          </ButtonLink>
        ) : (
          <ButtonLink href={href("/contact")} onClick={close} className="mt-5 w-full">
            {d.nav.contact}
          </ButtonLink>
        )}
      </div>
    );
  } else {
    const last = info.last;
    body = (
      <form onSubmit={submit} noValidate className="px-6 pb-7 sm:px-8">
        {last && (
          <div className="grid gap-2.5" role="radiogroup" aria-label={q.title}>
            <label className={option(kind === "repeat")}>
              <input type="radio" name="qb-kind" className="sr-only" checked={kind === "repeat"} onChange={() => setKind("repeat")} />
              {dot(kind === "repeat")}
              <span className="min-w-0 flex-1 text-sm">
                <span className="flex items-center gap-1.5 font-medium">
                  <History className="h-4 w-4 text-court-600" strokeWidth={1.7} /> {q.repeatTitle}
                </span>
                {last.lines.map((l, i) => (
                  <span key={i} className="mt-1 block text-ink-soft">
                    {l}
                  </span>
                ))}
                <span className="mt-1 block text-xs text-ink-mute">{fmt(q.repeatFrom, { number: last.number })}</span>
              </span>
              {info.confirmed && <span className="text-sm font-medium tabular">{money(last.total)}</span>}
            </label>
            <label className={option(kind === "request")}>
              <input type="radio" name="qb-kind" className="sr-only" checked={kind === "request"} onChange={() => setKind("request")} />
              {dot(kind === "request")}
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-4 w-4 text-court-600" strokeWidth={1.7} /> {q.newTitle}
                </span>
                <span className="mt-1 block text-ink-mute">{q.newText}</span>
              </span>
            </label>
          </div>
        )}

        <AnimatePresence initial={false}>
          {kind === "request" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
              <div className={cn("grid grid-cols-[1fr_auto] items-end gap-4", last && "pt-5")}>
                <Field label={q.racket} htmlFor="qb-racket" optional={q.optional}>
                  <input id="qb-racket" className="field" maxLength={80} placeholder={q.racketPlaceholder} value={racket} onChange={(e) => setRacket(e.target.value)} />
                </Field>
                <div>
                  <span className="mb-1.5 block text-sm font-medium">{q.quantity}</span>
                  <QtyStepper value={quantity} max={MAX_RACKETS} onChange={(n) => setQuantity(Math.max(1, Math.min(MAX_RACKETS, n)))} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Field label={q.wishes} htmlFor="qb-notes" optional={q.optional} className="mt-5">
          <textarea id="qb-notes" className="field min-h-[4.5rem] resize-y" rows={2} maxLength={1000} placeholder={q.wishesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        <div className="mt-5">
          {editContact ? (
            <fieldset>
              <legend className="mb-3 text-sm font-medium">{q.contactTitle}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={q.name} htmlFor="qb-name" error={errors.name} className="sm:col-span-2">
                  <input id="qb-name" className="field" autoComplete="name" value={contact.name} aria-invalid={!!errors.name} onChange={(e) => edit({ name: e.target.value })} />
                </Field>
                <Field label={q.phone} htmlFor="qb-phone" error={errors.phone}>
                  <input id="qb-phone" type="tel" className="field" autoComplete="tel" value={contact.phone} aria-invalid={!!errors.phone} onChange={(e) => edit({ phone: e.target.value })} />
                </Field>
                <Field label={q.email} htmlFor="qb-email" error={errors.email}>
                  <input id="qb-email" type="email" className="field" autoComplete="email" value={contact.email} aria-invalid={!!errors.email} onChange={(e) => edit({ email: e.target.value })} />
                </Field>
              </div>
            </fieldset>
          ) : (
            <div className="flex items-start gap-3 rounded-[12px] bg-sand/70 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-ink-mute">{q.contactTitle}</span>
                <span className="block truncate font-medium">{contact.name}</span>
                <span className="block truncate text-ink-soft">
                  {contact.phone} · {contact.email}
                </span>
              </span>
              <button type="button" onClick={() => setEditContact(true)} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8125rem] font-medium text-court-700 transition-colors hover:bg-paper">
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} /> {q.change}
              </button>
            </div>
          )}
        </div>

        {/* Honeypot: hidden from people, tempting for bots. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website <input ref={honeypot} tabIndex={-1} autoComplete="off" name="website" />
          </label>
        </div>

        <div className="mt-5 space-y-1.5 text-[0.8125rem] text-ink-mute">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-court-600" strokeWidth={1.7} />
            <span>{where}</span>
          </p>
          {info.confirmed ? (
            kind === "request" || !last ? (
              <p>{fmt(q.price, { price: money(info.labour) })}</p>
            ) : (
              last.stringOnRequest && <p>{t.plusStringNote}</p>
            )
          ) : (
            <p>{t.pricesPending}</p>
          )}
        </div>

        {serverError && (
          <p role="alert" className="mt-4 rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">
            {serverError}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-5 w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {q.sending}
            </>
          ) : (
            q.submit
          )}
        </Button>
        <p className="mt-3 text-center text-xs text-ink-mute">
          {withLinks(q.consent, {
            terms: (
              <Link key="t" href={href("/legal/terms")} target="_blank" className="underline underline-offset-2">
                {q.termsLink}
              </Link>
            ),
            privacy: (
              <Link key="p" href={href("/legal/privacy")} target="_blank" className="underline underline-offset-2">
                {q.privacyLink}
              </Link>
            ),
          })}
        </p>
        {fullLink}
      </form>
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-court-950/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-[61] flex items-end justify-center sm:items-center sm:p-6">
              <Dialog.Content asChild forceMount aria-describedby="qb-lead">
                <motion.div
                  className="pointer-events-auto relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] bg-chalk shadow-[0_30px_90px_-30px_rgb(18_36_26/0.55)] focus:outline-none sm:max-w-[30rem] sm:rounded-[20px]"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 40 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <header className="flex items-start justify-between gap-4 px-6 pb-5 pt-6 sm:px-8 sm:pt-7">
                    <div>
                      <Dialog.Title className="text-xl font-medium tracking-[-0.02em]">{q.title}</Dialog.Title>
                      <p id="qb-lead" className={cn("mt-1 text-sm text-ink-soft", done && "sr-only")}>
                        {info?.last && info.enabled && info.inStore ? q.leadRepeat : q.lead}
                      </p>
                    </div>
                    <Dialog.Close className="-mr-2 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-sand" aria-label={d.common.close}>
                      <X className="h-5 w-5" strokeWidth={1.6} />
                    </Dialog.Close>
                  </header>
                  {body}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

/**
 * Opens the quick booking. It is a link to the full booking form, so it still works before the page
 * has loaded its scripts and with a modifier key (new tab).
 */
function useOpenQuickBooking() {
  const setOpen = useUI((s) => s.setQuickBookOpen);
  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(true);
  };
}

/** A plain link that opens the quick booking (falls back to the full booking form). */
export function QuickBookLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const { href } = useI18n();
  return (
    <Link href={href("/stringing/book")} className={className} aria-haspopup="dialog" onClick={useOpenQuickBooking()}>
      {children}
    </Link>
  );
}

export function QuickBookTrigger({ className, variant = "accent", size = "lg", arrow = true, children }: { className?: string; variant?: React.ComponentProps<typeof ButtonLink>["variant"]; size?: React.ComponentProps<typeof ButtonLink>["size"]; arrow?: boolean; children?: React.ReactNode }) {
  const { d, href } = useI18n();
  const onClick = useOpenQuickBooking();
  return (
    <ButtonLink
      href={href("/stringing/book")}
      variant={variant}
      size={size}
      arrow={arrow}
      className={className}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      {children ?? d.quick.cta}
    </ButtonLink>
  );
}
