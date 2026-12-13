"use client";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { sendContact } from "@/app/actions/contact";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/checkout/Field";

/** `prefill` comes from "Ask for the price" on a product: the message names the product. */
export function ContactForm({ prefill }: { prefill?: { message: string } }) {
  const { d, locale } = useI18n();
  const [state, action, pending] = useActionState(sendContact, null);
  if (state?.ok)
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-[10px] border border-line bg-paper p-8">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-court-900 text-optic"><CheckCircle2 className="h-6 w-6" /></span>
        <p className="text-xl font-medium">{d.contact.sent}</p>
      </div>
    );
  const f = (k: string) => ({
    id: `c-${k}`,
    name: k,
    defaultValue: state?.values?.[k],
    "aria-invalid": state?.fields?.[k] ? true : undefined,
    "aria-describedby": state?.fields?.[k] ? `c-${k}-error` : undefined,
    className: "field",
  });
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <div className="absolute -left-[9999px]" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      {state?.error && <p role="alert" className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep sm:col-span-2">{state.error}</p>}
      <Field label={d.contact.name} error={state?.fields?.name} htmlFor="c-name"><input {...f("name")} autoComplete="name" /></Field>
      <Field label={d.contact.email} error={state?.fields?.email} htmlFor="c-email"><input {...f("email")} type="email" autoComplete="email" inputMode="email" /></Field>
      <Field label={d.contact.topic} htmlFor="c-topic">
        <select {...f("topic")} defaultValue={state?.values?.topic ?? "advice"}>
          {(Object.entries(d.contact.topics) as [string, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label={d.contact.orderNumber} optional={d.common.optional} htmlFor="c-orderNumber"><input {...f("orderNumber")} placeholder="VM…" /></Field>
      <Field label={d.contact.message} error={state?.fields?.message} htmlFor="c-message" className="sm:col-span-2">
        <textarea {...f("message")} defaultValue={state?.values?.message ?? prefill?.message} rows={6} maxLength={5000} />
      </Field>
      <p className="text-[0.8125rem] text-ink-mute sm:col-span-2">{d.contact.privacyNote}</p>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={pending} arrow>{pending ? d.contact.sending : d.contact.send}</Button>
      </div>
    </form>
  );
}
