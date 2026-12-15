import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { Lock } from "lucide-react";
import { resolveLocale, getI18n } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db, schema as s } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";
import { CheckoutForm, type CheckoutPrefill } from "@/components/checkout/CheckoutForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { d } = getI18n(await resolveLocale(params));
  return { title: d.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const locale = await resolveLocale(params);
  const { d } = getI18n(locale);
  const user = await getCurrentUser();
  const prefill: CheckoutPrefill = {};
  if (user) {
    Object.assign(prefill, { email: user.email, phone: user.phone ?? "", fullName: user.name });
    const addr = await db.select().from(s.addresses).where(and(eq(s.addresses.userId, user.id))).orderBy(desc(s.addresses.isDefault), desc(s.addresses.updatedAt)).get();
    if (addr) Object.assign(prefill, { fullName: addr.fullName, line1: addr.line1, line2: addr.line2 ?? "", postalCode: addr.postalCode, city: addr.city, country: addr.country, phone: addr.phone || prefill.phone });
  }
  const provider = activeProvider();
  const demo = provider === "demo";
  return (
    <>
      <header className="container-x flex flex-wrap items-end justify-between gap-4 pb-8 pt-10">
        <h1 className="t-display text-[clamp(2.4rem,5vw,4rem)]">{d.checkout.title}</h1>
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Lock className="h-4 w-4 text-court-600" />{d.checkout.secure}</p>
      </header>
      {demo && (
        <div className="container-x mb-6">
          <p className="rounded-[8px] bg-optic-soft px-4 py-3 text-sm text-court-900">{d.checkout.testMode}</p>
        </div>
      )}
      <CheckoutForm prefill={prefill} payment={provider === "manual" ? "later" : demo ? "demo" : "online"} ratesConfirmed={(await getSettings()).shipping.confirmed} signedIn={!!user} />
    </>
  );
}
