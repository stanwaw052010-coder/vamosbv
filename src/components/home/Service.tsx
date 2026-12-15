import { Truck, CreditCard, Languages, MessageCircleQuestion } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { Reveal } from "@/components/ui/Reveal";

const ICONS = [Truck, CreditCard, Languages, MessageCircleQuestion];

/** `payLater`: no online payment yet, so the "secure payment" item says how payment works instead. */
export function Service({ d, payLater = false }: { d: Dictionary; payLater?: boolean }) {
  return (
    <section className="border-t border-line bg-paper" aria-labelledby="service-title">
      <div className="container-x py-14 sm:py-16">
        <h2 id="service-title" className="sr-only">{d.home.serviceTitle}</h2>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {d.home.service.map((s, i) => (payLater && i === 1 ? d.home.servicePayLater : s)).map((s, i) => {
            const Icon = ICONS[i];
            return (
              <Reveal as="li" key={s.title} delay={i * 0.06} className="flex gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-court-100 text-court-700">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <span>
                  <span className="block font-medium">{s.title}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{s.text}</span>
                </span>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
