import type { Metadata } from "next";
import { requireAdminRole } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { fromCents } from "@/lib/admin/forms";
import { AdminPage, Card, Flash, Label, ruText } from "@/components/admin/ui";
import { Localized, Submit } from "@/components/admin/client";
import { saveFestive, savePolicies, saveShipping, saveStoreInfo } from "@/app/admin/actions/settings";
import { festiveState } from "@/lib/festive";
import { saveStringingSettings } from "@/app/admin/actions/stringing";

export const metadata: Metadata = { title: "Настройки" };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  await requireAdminRole();
  const sp = await searchParams;
  const { store, shipping, policies, stringing: st, festive } = await getSettings();
  const festiveNow = festiveState(festive.newYear);
  const price = (name: string, label: string, value: number, toggle?: { name: string; on: boolean }) => (
    <div>
      <Label htmlFor={`st-${name}`}>{label}</Label>
      <div className="flex items-center gap-3">
        <input id={`st-${name}`} name={name} defaultValue={fromCents(value)} className="field !w-28 tabular" inputMode="decimal" />
        {toggle && (
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name={toggle.name} defaultChecked={toggle.on} className="h-4 w-4 accent-court-900" /> Предлагать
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
    <AdminPage title="Настройки" description="Данные магазина, доставка и юридические тексты. Здесь ничего не выдумано: пустые поля показываются на сайте как «будет указано магазином».">
      <Flash sp={sp} />
      <nav className="mb-6 flex flex-wrap gap-1.5 text-sm">
        {[["#store", "Данные магазина"], ["#festive", "Новый год"], ["#stringing", "Перетяжка"], ["#shipping", "Доставка"], ["#policies", "Правила"]].map(([h, l]) => (
          <a key={h} href={h} className="rounded-full border border-line px-3 py-1.5 text-ink-soft hover:border-ink">{l}</a>
        ))}
      </nav>
      <div className="space-y-6">
        <section id="store" className="scroll-mt-6">
          <Card title="Данные магазина" description="Показываются в подвале сайта, на странице контактов, в письмах и в данных для поисковиков.">
            <form action={saveStoreInfo} className="grid gap-4 md:grid-cols-2">
              {field("legalName", "Юридическое название компании")}
              {field("vatNumber", "Номер НДС (VAT)", undefined, "BE0…")}
              {field("email", "E-mail для покупателей")}
              {field("phone", "Телефон")}
              <div>
                <Label htmlFor="s-address">Адрес</Label>
                <textarea id="s-address" name="address" rows={3} defaultValue={store.address} className="field" />
              </div>
              <div>
                <Label htmlFor="s-openingHours">Часы работы / время ответа</Label>
                <textarea id="s-openingHours" name="openingHours" rows={3} defaultValue={store.openingHours} className="field" />
              </div>
              {field("instagramHandle", "Instagram", "без @")}
              {field("facebookUrl", "Страница Facebook", "https://…")}
              <div className="md:col-span-2"><Localized name="about" label="Текст страницы «О нас»" value={store.about} multiline rows={6} hint="Markdown" /></div>
              <div className="md:col-span-2"><Submit>Сохранить данные магазина</Submit></div>
            </form>
          </Card>
        </section>

        <section id="festive" className="scroll-mt-6">
          <Card title="Новогоднее оформление" description="Снег с теннисными мячиками и поздравление с отсчётом до Нового года на главном экране, шапка Деда Мороза на логотипе, гирлянда под меню и блок «Подарок теннисисту» на главной. Покупатель может выключить снег у себя кнопкой со снежинкой.">
            <form action={saveFestive} className="space-y-5">
              <fieldset className="grid gap-2.5 sm:grid-cols-3">
                <legend className="sr-only">Режим</legend>
                {([
                  ["auto", "Автоматически", "с 1 декабря по 10 января"],
                  ["on", "Включено", "всегда, пока не выключите"],
                  ["off", "Выключено", "обычный вид сайта"],
                ] as const).map(([v, label, hint]) => (
                  <label key={v} className="flex cursor-pointer items-start gap-3 rounded-[8px] border border-line px-4 py-3 has-[:checked]:border-court-900 has-[:checked]:bg-court-100/50">
                    <input type="radio" name="newYear" value={v} defaultChecked={festive.newYear === v} className="mt-1 h-4 w-4 accent-court-900" />
                    <span>
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-ink-mute">{hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <p className="text-sm text-ink-soft">Сейчас на сайте: {festiveNow ? <strong className="font-medium text-court-700">новогоднее оформление включено</strong> : "обычный вид"}.</p>
              <Submit>Сохранить</Submit>
            </form>
          </Card>
        </section>

        <section id="stringing" className="scroll-mt-6">
          <Card title="Перетяжка" description="Цены за одну ракетку, с НДС. Струна считается по её цене для перетяжки (или цене комплекта «set») из карточки товара. Клиенты платят в магазине; при записи показывается предварительная сумма.">
            <form action={saveStringingSettings} className="space-y-6">
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="enabled" defaultChecked={st.enabled} className="h-4 w-4 accent-court-900" /> Принимать онлайн-запись</label>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="confirmed" defaultChecked={st.confirmed} className="h-4 w-4 accent-court-900" /> Цены подтверждены (убирает пометку «цены предварительные»)</label>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {price("labour", "Работа с нашей струной (€)", st.labour)}
                {price("ownStringLabour", "Работа со струной клиента (€)", st.ownStringLabour)}
                {price("expressPrice", "Доплата за срочность (€)", st.express.price, { name: "expressEnabled", on: st.express.enabled })}
                {price("overgripPrice", "Овергрип (€)", st.overgrip.price, { name: "overgripEnabled", on: st.overgrip.enabled })}
                {price("stencilPrice", "Логотип на струнах (€)", st.stencil.price, { name: "stencilEnabled", on: st.stencil.enabled })}
                {price("returnPostPrice", "Возврат почтой по Бельгии (€ за запись)", st.returnByPost.price, { name: "returnPostEnabled", on: st.returnByPost.enabled })}
              </div>
              <fieldset>
                <legend className="mb-2 text-[0.8125rem] font-medium">Как клиенты могут сдать ракетки</legend>
                <div className="flex flex-wrap gap-x-8 gap-y-2">
                  <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="dropInStore" defaultChecked={st.dropOff.inStore} className="h-4 w-4 accent-court-900" /> В магазине</label>
                  <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="dropByPost" defaultChecked={st.dropOff.byPost} className="h-4 w-4 accent-court-900" /> Почтой</label>
                </div>
              </fieldset>
              <div className="grid gap-5 lg:grid-cols-2">
                <Localized name="turnaround" label="Обычный срок" hint="например «Готово за 2 рабочих дня» — оставьте пустым, чтобы ничего не обещать" value={st.turnaround} />
                <Localized name="expressTurnaround" label="Срочный срок" hint="например «В тот же день, если сдать до 11:00»" value={st.express.turnaround} />
              </div>
              <Localized name="instructions" label="Полезно знать перед визитом" hint="показывается на странице перетяжки (Markdown)" value={st.instructions} multiline rows={5} />
              <Submit>Сохранить перетяжку</Submit>
            </form>
          </Card>
        </section>

        <section id="shipping" className="scroll-mt-6">
          <Card title="Доставка" description="Тарифы по зонам, в евро с НДС. Оставьте тариф пустым, если способ доставки в этой зоне не предлагается.">
            <form action={saveShipping} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="thr" hint="пусто = без бесплатной доставки">Бесплатная доставка от (€)</Label>
                  <input id="thr" name="threshold" defaultValue={fromCents(shipping.freeShippingThreshold)} className="field" inputMode="decimal" />
                </div>
                <label className="flex items-start gap-3 self-end rounded-[8px] bg-optic-soft p-3 text-sm">
                  <input type="checkbox" name="confirmed" defaultChecked={shipping.confirmed} className="mt-0.5 h-4 w-4 accent-court-900" />
                  <span><span className="font-medium">Тарифы подтверждены.</span> <span className="text-ink-soft">Убирает с сайта пометку «тарифы предварительные».</span></span>
                </label>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-medium">Зоны</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {shipping.zones.map((z) => (
                    <div key={z.id} className="rounded-[8px] border border-line p-3">
                      <input name={`zone:${z.id}:name`} defaultValue={z.name} className="field !py-2 text-sm font-medium" aria-label="Название зоны" />
                      <input name={`zone:${z.id}:countries`} defaultValue={z.countries.join(", ")} className="field mt-2 !py-2 font-mono text-xs" aria-label="Коды стран" />
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-ink-mute">Коды стран ISO через запятую. Каждая страна — только в одной зоне.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="admin-table w-full min-w-[48rem] text-sm">
                  <thead>
                    <tr>
                      <th>Способ</th>
                      {shipping.zones.map((z) => <th key={z.id} className="!text-right">{z.name}</th>)}
                      <th>Вкл.</th>
                      <th>Бесплатно от порога</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipping.methods.map((m) => (
                      <tr key={m.id}>
                        <td className="min-w-[14rem]">
                          <details>
                            <summary className="cursor-pointer font-medium">{ruText(m.label)}</summary>
                            <div className="mt-3 space-y-3">
                              <Localized name={`label:${m.id}`} label="Название" value={m.label} />
                              <Localized name={`eta:${m.id}`} label="Срок доставки" value={m.eta} />
                            </div>
                          </details>
                          <span className="text-xs text-ink-mute">{m.carrier} · {{ home: "до двери", pickup: "пункт выдачи", express: "экспресс" }[m.type] ?? m.type}</span>
                        </td>
                        {shipping.zones.map((z) => (
                          <td key={z.id} className="text-right">
                            <input name={`rate:${m.id}:${z.id}`} defaultValue={fromCents(m.rates[z.id])} className="field !w-24 !py-1.5 text-right tabular" inputMode="decimal" aria-label={`${ruText(m.label)}: тариф для зоны ${z.name}`} placeholder="—" />
                          </td>
                        ))}
                        <td><input type="checkbox" name={`enabled:${m.id}`} defaultChecked={m.enabled} className="h-4 w-4 accent-court-900" aria-label="Включён" /></td>
                        <td><input type="checkbox" name={`free:${m.id}`} defaultChecked={m.freeEligible} className="h-4 w-4 accent-court-900" aria-label="Бесплатно от порога" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Submit>Сохранить доставку</Submit>
            </form>
          </Card>
        </section>

        <section id="policies" className="scroll-mt-6">
          <Card title="Правила" description="Напишите или вставьте тексты магазина (Markdown: ## заголовки, - списки, **жирный**). Покажите их юристу — пока поля пустые, на сайте видна заглушка.">
            <form action={savePolicies} className="space-y-6">
              <Localized name="returns" label="Возврат и обмен" value={policies.returns} multiline rows={8} />
              <Localized name="terms" label="Условия продажи" value={policies.terms} multiline rows={10} />
              <Localized name="privacy" label="Политика конфиденциальности" value={policies.privacy} multiline rows={10} />
              <Submit>Сохранить правила</Submit>
            </form>
          </Card>
        </section>
      </div>
    </AdminPage>
  );
}
