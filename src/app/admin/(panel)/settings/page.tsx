import type { Metadata } from "next";
import { requireAdminRole } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { fromCents } from "@/lib/admin/forms";
import { AdminPage, Card, Flash, Label } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { savePolicies, saveShipping, saveStoreInfo } from "@/app/admin/actions/settings";
import { saveStringingSettings } from "@/app/admin/actions/stringing";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  await requireAdminRole();
  const sp = await searchParams;
  const { store, shipping, policies, stringing: st } = await getSettings();
  const price = (name: string, label: string, value: number, toggle?: { name: string; on: boolean }) => (
    <div>
      <Label htmlFor={`st-${name}`}>{label}</Label>
      <div className="flex items-center gap-3">
        <input id={`st-${name}`} name={name} defaultValue={fromCents(value)} className="field !w-28 tabular" inputMode="decimal" />
        {toggle && (
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name={toggle.name} defaultChecked={toggle.on} className="h-4 w-4 accent-court-900" /> Offered
          </label>
        )}
      </div>
    </div>
  );
  const field = (name: keyof typeof store, label: string, hint?: string, placeholder?: string) => (
    <div>
      <Label htmlFor={`s-${name}`} hint={hint}>{label}</Label>
      <input id={`s-${name}`} name={name} defaultValue={String(store[name] ?? "")} className="field" placeholder={placeholder} />
    </div>
  );
  return (
    <AdminPage title="Settings" description="Store details, shipping and legal texts. Nothing here is invented: empty fields show “to be provided by the store” in the shop.">
      <Flash sp={sp} />
      <nav className="mb-6 flex flex-wrap gap-1.5 text-sm">
        {[["#store", "Store details"], ["#stringing", "Stringing"], ["#shipping", "Shipping"], ["#policies", "Policies"]].map(([h, l]) => (
          <a key={h} href={h} className="rounded-full border border-line px-3 py-1.5 text-ink-soft hover:border-ink">{l}</a>
        ))}
      </nav>
      <div className="space-y-6">
        <section id="store" className="scroll-mt-6">
          <Card title="Store details" description="Shown in the footer, contact page, emails and structured data.">
            <form action={saveStoreInfo} className="grid gap-4 md:grid-cols-2">
              {field("legalName", "Legal / company name")}
              {field("vatNumber", "VAT number", undefined, "BE0…")}
              {field("email", "Customer service email")}
              {field("phone", "Phone")}
              <div>
                <Label htmlFor="s-address">Address</Label>
                <textarea id="s-address" name="address" rows={3} defaultValue={store.address} className="field" />
              </div>
              <div>
                <Label htmlFor="s-openingHours">Opening hours / response times</Label>
                <textarea id="s-openingHours" name="openingHours" rows={3} defaultValue={store.openingHours} className="field" />
              </div>
              {field("instagramHandle", "Instagram handle", "without @")}
              {field("facebookUrl", "Facebook page", "https://…")}
              <div className="md:col-span-2"><Localized name="about" label="About page story" value={store.about} multiline rows={6} hint="Markdown" /></div>
              <div className="md:col-span-2"><Submit>Save store details</Submit></div>
            </form>
          </Card>
        </section>

        <section id="stringing" className="scroll-mt-6">
          <Card title="Stringing service" description="Prices are per racket, including VAT. The string itself is charged at its stringing price (or its “set” price) from the product page. Customers pay in the shop; the booking shows an estimate.">
            <form action={saveStringingSettings} className="space-y-6">
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="enabled" defaultChecked={st.enabled} className="h-4 w-4 accent-court-900" /> Accept online bookings</label>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="confirmed" defaultChecked={st.confirmed} className="h-4 w-4 accent-court-900" /> These prices are confirmed (hides the “placeholder prices” note)</label>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {price("labour", "Labour with our string (€)", st.labour)}
                {price("ownStringLabour", "Labour with customer’s string (€)", st.ownStringLabour)}
                {price("expressPrice", "Express surcharge (€)", st.express.price, { name: "expressEnabled", on: st.express.enabled })}
                {price("overgripPrice", "Overgrip (€)", st.overgrip.price, { name: "overgripEnabled", on: st.overgrip.enabled })}
                {price("stencilPrice", "Logo stencil (€)", st.stencil.price, { name: "stencilEnabled", on: st.stencil.enabled })}
                {price("returnPostPrice", "Return by post, Belgium (€ per booking)", st.returnByPost.price, { name: "returnPostEnabled", on: st.returnByPost.enabled })}
              </div>
              <fieldset>
                <legend className="mb-2 text-[0.8125rem] font-medium">How customers can bring rackets</legend>
                <div className="flex flex-wrap gap-x-8 gap-y-2">
                  <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="dropInStore" defaultChecked={st.dropOff.inStore} className="h-4 w-4 accent-court-900" /> At the shop</label>
                  <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="dropByPost" defaultChecked={st.dropOff.byPost} className="h-4 w-4 accent-court-900" /> By post</label>
                </div>
              </fieldset>
              <div className="grid gap-5 lg:grid-cols-2">
                <Localized name="turnaround" label="Standard turnaround" hint="e.g. “Ready within 2 working days” — leave empty to promise nothing" value={st.turnaround} />
                <Localized name="expressTurnaround" label="Express turnaround" hint="e.g. “Same day if dropped off before 11:00”" value={st.express.turnaround} />
              </div>
              <Localized name="instructions" label="Good to know before you come" hint="shown on the stringing page (Markdown)" value={st.instructions} multiline rows={5} />
              <Submit>Save stringing</Submit>
            </form>
          </Card>
        </section>

        <section id="shipping" className="scroll-mt-6">
          <Card title="Shipping" description="Rates are per zone, in euro incl. VAT. Leave a rate empty when the method is not offered in that zone.">
            <form action={saveShipping} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="thr" hint="empty = no free delivery">Free delivery from (€)</Label>
                  <input id="thr" name="threshold" defaultValue={fromCents(shipping.freeShippingThreshold)} className="field" inputMode="decimal" />
                </div>
                <label className="flex items-start gap-3 self-end rounded-[8px] bg-optic-soft p-3 text-sm">
                  <input type="checkbox" name="confirmed" defaultChecked={shipping.confirmed} className="mt-0.5 h-4 w-4 accent-court-900" />
                  <span><span className="font-medium">These rates are confirmed.</span> <span className="text-ink-soft">Removes the “placeholder rates” notice from the shop.</span></span>
                </label>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-medium">Zones</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {shipping.zones.map((z) => (
                    <div key={z.id} className="rounded-[8px] border border-line p-3">
                      <input name={`zone:${z.id}:name`} defaultValue={z.name} className="field !py-2 text-sm font-medium" aria-label="Zone name" />
                      <input name={`zone:${z.id}:countries`} defaultValue={z.countries.join(", ")} className="field mt-2 !py-2 font-mono text-xs" aria-label="Country codes" />
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-ink-mute">ISO country codes, comma separated. Each country belongs to one zone.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="admin-table w-full min-w-[48rem] text-sm">
                  <thead>
                    <tr>
                      <th>Method</th>
                      {shipping.zones.map((z) => <th key={z.id} className="!text-right">{z.name}</th>)}
                      <th>On</th>
                      <th>Free ≥ threshold</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipping.methods.map((m) => (
                      <tr key={m.id}>
                        <td className="min-w-[14rem]">
                          <details>
                            <summary className="cursor-pointer font-medium">{m.label.en}</summary>
                            <div className="mt-3 space-y-3">
                              <Localized name={`label:${m.id}`} label="Label" value={m.label} />
                              <Localized name={`eta:${m.id}`} label="Delivery time" value={m.eta} />
                            </div>
                          </details>
                          <span className="text-xs text-ink-mute">{m.carrier} · {m.type}</span>
                        </td>
                        {shipping.zones.map((z) => (
                          <td key={z.id} className="text-right">
                            <input name={`rate:${m.id}:${z.id}`} defaultValue={fromCents(m.rates[z.id])} className="field !w-24 !py-1.5 text-right tabular" inputMode="decimal" aria-label={`${m.label.en} rate for ${z.name}`} placeholder="—" />
                          </td>
                        ))}
                        <td><input type="checkbox" name={`enabled:${m.id}`} defaultChecked={m.enabled} className="h-4 w-4 accent-court-900" aria-label="Enabled" /></td>
                        <td><input type="checkbox" name={`free:${m.id}`} defaultChecked={m.freeEligible} className="h-4 w-4 accent-court-900" aria-label="Free above threshold" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Submit>Save shipping</Submit>
            </form>
          </Card>
        </section>

        <section id="policies" className="scroll-mt-6">
          <Card title="Policies" description="Write or paste the texts provided by the store (Markdown: ## headings, - lists, **bold**). Have them checked by a legal adviser — the shop shows a placeholder until they are filled in.">
            <form action={savePolicies} className="space-y-6">
              <Localized name="returns" label="Returns & exchanges" value={policies.returns} multiline rows={8} />
              <Localized name="terms" label="Terms & conditions" value={policies.terms} multiline rows={10} />
              <Localized name="privacy" label="Privacy policy" value={policies.privacy} multiline rows={10} />
              <Submit>Save policies</Submit>
            </form>
          </Card>
        </section>
      </div>
    </AdminPage>
  );
}
