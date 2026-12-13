"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, MailCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { intlLocale } from "@/lib/i18n/config";
import { shippingCountries } from "@/config/site";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/checkout/Field";
import {
  changePassword,
  deleteAccount,
  login,
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  saveAddress,
  updateProfile,
  type FormState,
} from "@/app/actions/auth";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; state: FormState; hint?: string; optional?: boolean; className?: string };

function Input({ name, label, state, hint, optional, className, type = "text", defaultValue, ...rest }: InputProps) {
  const { d } = useI18n();
  const id = `f-${name}`;
  const error = state?.fields?.[name];
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <Field label={label} error={error} hint={hint} optional={optional ? d.common.optional : undefined} htmlFor={id} className={className}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={isPw && show ? "text" : type}
          defaultValue={state?.values?.[name] ?? (defaultValue as string | undefined)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`field ${isPw ? "pr-12" : ""}`}
          {...rest}
        />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-mute hover:text-ink"
            aria-label={show ? d.account.hidePassword : d.account.showPassword}
            aria-pressed={show}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </Field>
  );
}

function FormError({ state }: { state: FormState }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep">
      {state.error}
    </p>
  );
}

function Success({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2.5 rounded-[8px] bg-court-100/60 px-4 py-3 text-sm text-court-800">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { d, locale, href } = useI18n();
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next ?? ""} />
      <FormError state={state} />
      <Input name="email" type="email" label={d.account.email} state={state} autoComplete="email" inputMode="email" required />
      <div>
        <Input name="password" type="password" label={d.account.password} state={state} autoComplete="current-password" required />
        <Link href={href("/account/reset")} className="mt-2 inline-block text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
          {d.account.forgot}
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending} arrow>
        {pending ? d.common.loading : d.account.login}
      </Button>
      <p className="text-center text-sm text-ink-soft">
        {d.account.noAccount}{" "}
        <Link href={href(`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`)} className="font-medium text-ink underline underline-offset-4">
          {d.account.register}
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const { d, locale, href } = useI18n();
  const [state, action, pending] = useActionState(register, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next ?? ""} />
      {/* Honeypot: hidden from people, tempting for bots. */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <FormError state={state} />
      <Input name="name" label={d.account.name} state={state} autoComplete="name" required />
      <Input name="email" type="email" label={d.account.email} state={state} autoComplete="email" inputMode="email" required />
      <Input name="password" type="password" label={d.account.password} hint={d.account.passwordHint} state={state} autoComplete="new-password" minLength={8} required />
      <p className="text-[0.8125rem] leading-relaxed text-ink-mute">
        {d.account.registerTerms}{" "}
        <Link href={href("/legal/terms")} className="underline underline-offset-2">{d.footer.terms}</Link> ·{" "}
        <Link href={href("/legal/privacy")} className="underline underline-offset-2">{d.footer.privacy}</Link>
      </p>
      <Button type="submit" size="lg" className="w-full" disabled={pending} arrow>
        {pending ? d.common.loading : d.account.register}
      </Button>
      <p className="text-center text-sm text-ink-soft">
        {d.account.haveAccount}{" "}
        <Link href={href(`/account/login${next ? `?next=${encodeURIComponent(next)}` : ""}`)} className="font-medium text-ink underline underline-offset-4">
          {d.account.login}
        </Link>
      </p>
    </form>
  );
}

export function ResetRequestForm() {
  const { d, locale, href } = useI18n();
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  if (state?.ok)
    return (
      <div className="space-y-6">
        <Success>{d.account.resetSent}</Success>
        <Link href={href("/account/login")} className="inline-block text-sm font-medium underline underline-offset-4">{d.account.login}</Link>
      </div>
    );
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <FormError state={state} />
      <Input name="email" type="email" label={d.account.email} state={state} autoComplete="email" inputMode="email" required />
      <Button type="submit" size="lg" className="w-full" disabled={pending} arrow>
        {pending ? d.common.loading : d.account.resetSend}
      </Button>
      <p className="text-center text-sm">
        <Link href={href("/account/login")} className="text-ink-soft underline underline-offset-4 hover:text-ink">{d.common.back}</Link>
      </p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { d, locale, href } = useI18n();
  const [state, action, pending] = useActionState(resetPassword, null);
  if (state?.ok)
    return (
      <div className="space-y-6">
        <Success>{d.account.resetDone}</Success>
        <Button onClick={() => window.location.assign(href("/account/login"))} arrow>{d.account.login}</Button>
      </div>
    );
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      <FormError state={state} />
      {state?.error && (
        <Link href={href("/account/reset")} className="inline-block text-sm font-medium underline underline-offset-4">{d.account.resetSend}</Link>
      )}
      <Input name="password" type="password" label={d.account.newPassword} hint={d.account.passwordHint} state={state} autoComplete="new-password" minLength={8} required />
      <Button type="submit" size="lg" className="w-full" disabled={pending} arrow>
        {pending ? d.common.loading : d.common.save}
      </Button>
    </form>
  );
}

function Card({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[10px] border border-line bg-paper p-6 sm:p-8">
      <h2 className="text-xl font-medium">{title}</h2>
      {text && <p className="mt-1.5 text-sm text-ink-mute">{text}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function ProfileForm({ user }: { user: { name: string; email: string; phone: string | null; verified: boolean } }) {
  const { d, locale } = useI18n();
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <Card title={d.account.details}>
      <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <Input name="name" label={d.account.name} state={state} defaultValue={user.name} autoComplete="name" className="sm:col-span-2" />
        <Field label={d.account.email} hint={`${user.verified ? `✓ ${d.account.emailConfirmed}` : d.account.emailNotConfirmed}. ${d.account.emailFixed}`} htmlFor="f-email-ro">
          <input id="f-email-ro" value={user.email} readOnly className="field cursor-not-allowed bg-sand/50 text-ink-soft" />
        </Field>
        <Input name="phone" type="tel" label={d.account.phone} state={state} defaultValue={user.phone ?? ""} autoComplete="tel" optional />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <Button type="submit" disabled={pending}>{pending ? d.common.loading : d.common.save}</Button>
          {state?.ok && <span role="status" className="flex items-center gap-1.5 text-sm text-court-700"><CheckCircle2 className="h-4 w-4" />{d.account.profileSaved}</span>}
        </div>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const { d, locale } = useI18n();
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <Card title={d.account.changePassword}>
      <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate key={state?.ok ? "done" : "form"}>
        <input type="hidden" name="locale" value={locale} />
        <FormError state={state} />
        <Input name="current" type="password" label={d.account.currentPassword} state={state} autoComplete="current-password" />
        <Input name="password" type="password" label={d.account.newPassword} hint={d.account.passwordHint} state={state} autoComplete="new-password" minLength={8} />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <Button type="submit" variant="outline" disabled={pending}>{pending ? d.common.loading : d.account.changePassword}</Button>
          {state?.ok && <span role="status" className="flex items-center gap-1.5 text-sm text-court-700"><CheckCircle2 className="h-4 w-4" />{d.account.passwordChanged}</span>}
        </div>
      </form>
    </Card>
  );
}

type Address = { fullName: string; line1: string; line2: string | null; postalCode: string; city: string; country: string; phone: string | null } | null;

export function AddressForm({ address, name }: { address: Address; name: string }) {
  const { d, locale } = useI18n();
  const [state, action, pending] = useActionState(saveAddress, null);
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([intlLocale[locale]], { type: "region" });
    return [...shippingCountries].map((c) => ({ code: c, name: names.of(c) ?? c })).sort((a, b) => (a.code === "BE" ? -1 : b.code === "BE" ? 1 : a.name.localeCompare(b.name, intlLocale[locale])));
  }, [locale]);
  const v = (k: keyof NonNullable<Address>) => (address?.[k] as string | null) ?? "";
  return (
    <Card title={d.account.address} text={address ? d.account.addressHint : d.account.noAddress}>
      <form action={action} className="grid gap-5 sm:grid-cols-6" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <Input name="fullName" label={d.checkout.fullName} state={state} defaultValue={v("fullName") || name} autoComplete="name" className="sm:col-span-6" />
        <Input name="line1" label={d.checkout.address1} state={state} defaultValue={v("line1")} autoComplete="address-line1" className="sm:col-span-4" />
        <Input name="line2" label={d.checkout.address2} state={state} defaultValue={v("line2")} autoComplete="address-line2" optional className="sm:col-span-2" />
        <Input name="postalCode" label={d.checkout.postalCode} state={state} defaultValue={v("postalCode")} autoComplete="postal-code" className="sm:col-span-2" />
        <Input name="city" label={d.checkout.city} state={state} defaultValue={v("city")} autoComplete="address-level2" className="sm:col-span-2" />
        <Field label={d.checkout.country} htmlFor="f-country" className="sm:col-span-2">
          <select id="f-country" name="country" defaultValue={state?.values?.country ?? (v("country") || "BE")} className="field" autoComplete="country">
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-6">
          <Button type="submit" disabled={pending}>{pending ? d.common.loading : d.common.save}</Button>
          {state?.ok && <span role="status" className="flex items-center gap-1.5 text-sm text-court-700"><CheckCircle2 className="h-4 w-4" />{d.account.addressSaved}</span>}
        </div>
      </form>
    </Card>
  );
}

/** Shown on every account page until the customer opens the confirmation link. */
export function VerifyBanner({ email, noMail }: { email: string; noMail: boolean }) {
  const { d, locale, fmt } = useI18n();
  const [state, action, pending] = useActionState(resendVerification, null);
  // Registration redirects here with ?welcome=1.
  const welcome = useSearchParams().get("welcome") === "1";
  return (
    <section aria-labelledby="verify-title" className="flex flex-col gap-4 rounded-[10px] border border-optic-deep/40 bg-optic/15 p-5 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-court-900 text-optic" aria-hidden>
        <MailCheck className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        {welcome && (
          <p role="status" className="mb-2 flex items-center gap-1.5 text-sm font-medium text-court-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {d.account.created}
          </p>
        )}
        <h2 id="verify-title" className="font-medium">{d.account.verifyTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft [overflow-wrap:anywhere]">{fmt(d.account.verifyText, { email })}</p>
        {noMail && <p className="mt-2 text-sm text-ink-mute">{d.account.verifyNoMail}</p>}
        <form action={action} className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" size="sm" variant="outline" disabled={pending || !!state?.ok}>{pending ? d.common.loading : d.account.verifyResend}</Button>
          {state?.ok && <span role="status" className="flex items-center gap-1.5 text-sm text-court-700"><CheckCircle2 className="h-4 w-4 shrink-0" />{d.account.verifyResent}</span>}
          {state?.error && <span role="alert" className="text-sm text-clay-deep">{state.error}</span>}
        </form>
      </div>
    </section>
  );
}

export function DeleteAccountForm() {
  const { d, locale } = useI18n();
  const [state, action, pending] = useActionState(deleteAccount, null);
  const confirmError = state?.fields?.confirm;
  return (
    <Card title={d.account.deleteTitle} text={d.account.deleteText}>
      <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <div className="sm:col-span-2"><FormError state={state} /></div>
        <Input name="password" type="password" label={d.account.currentPassword} state={state} autoComplete="current-password" />
        <div className="sm:col-span-2">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 shrink-0 accent-clay" aria-invalid={confirmError ? true : undefined} aria-describedby={confirmError ? "f-confirm-error" : undefined} />
            <span>{d.account.deleteConfirm}</span>
          </label>
          {confirmError && <p id="f-confirm-error" className="mt-2 text-sm text-clay-deep">{confirmError}</p>}
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="outline" disabled={pending} className="border-clay/50 text-clay-deep hover:border-clay hover:bg-clay-soft">
            {pending ? d.common.loading : d.account.deleteButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
