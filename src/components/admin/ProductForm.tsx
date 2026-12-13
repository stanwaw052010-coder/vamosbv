"use client";
import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/app/admin/actions/products";
import { Button } from "@/components/ui/Button";
import { Localized } from "./client";
import { cn } from "@/lib/cn";

type Loc = Partial<Record<"en" | "nl" | "de" | "fr" | "ru", string>>;
export type AttrMeta = { key: string; label: string; type: string; unit?: string; values: { v: string; label: string }[] };
export type ProductInput = {
  id?: number;
  name: string;
  slug: string;
  sku: string;
  brandId: number | "";
  categoryId: number | "";
  status: "active" | "draft" | "archived";
  featured: boolean;
  isNew: boolean;
  price: string;
  compareAtPrice: string;
  stringingPrice: string;
  tagline: Loc | null;
  description: Loc | null;
  optionKey: string;
  colorName: string;
  colorHex: string;
  styleGroup: string;
  specs: { key: string; value: string }[];
  variants: { id?: number; optionValue: string; sku: string; price: string; stock: string }[];
  isDemo?: boolean;
};

const OPTION_KEYS = [
  { v: "", label: "Без вариантов (один товар)" },
  { v: "grip", label: "Размер ручки (например 1, 2, 3 → L1…)" },
  { v: "size", label: "Размер (например 42, M)" },
  { v: "pack", label: "Упаковка (например 4:tubes)" },
  { v: "length", label: "Длина (set — комплект / reel — бобина)" },
];

function Text({ label, hint, error, className, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[0.8125rem] font-medium">
        {label}
        {hint && <span className="ml-1.5 font-normal text-ink-mute">{hint}</span>}
      </span>
      <input className="field" aria-invalid={error ? true : undefined} {...p} />
      {error && <span className="mt-1 block text-xs text-clay">{error}</span>}
    </label>
  );
}

export function ProductForm({ initial, brands, categories, attributes }: { initial: ProductInput; brands: { id: number; name: string }[]; categories: { id: number; label: string; slug?: string }[]; attributes: AttrMeta[] }) {
  const [v, setV] = useState<ProductInput>(initial);
  const [state, action, pending] = useActionState<ProductFormState, FormData>(saveProduct, null);
  const set = <K extends keyof ProductInput>(k: K, val: ProductInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const attrByKey = useMemo(() => new Map(attributes.map((a) => [a.key, a])), [attributes]);
  const e = state?.fields ?? {};
  const totalStock = v.variants.reduce((n, r) => n + (Number(r.stock) || 0), 0);
  const isString = categories.find((c) => c.id === v.categoryId)?.slug === "strings" || v.specs.some((r) => r.key === "productType" && r.value === "string");

  return (
    <form
      action={(fd) => {
        // Localized fields are read from the form; everything else travels as JSON.
        const { tagline: _t, description: _d, ...rest } = v;
        fd.set("payload", JSON.stringify(rest));
        return action(fd);
      }}
      className="grid gap-6 xl:grid-cols-3"
    >
      {state?.error && <p role="alert" className="rounded-[8px] bg-clay-soft px-4 py-3 text-sm text-clay-deep xl:col-span-3">{state.error}</p>}
      <div className="space-y-6 xl:col-span-2">
        <section className="space-y-5 rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-medium">Основное</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Text label="Название товара" hint="как на сайте, вместе с брендом" value={v.name} onChange={(x) => set("name", x.target.value)} error={e.name} required className="sm:col-span-2" />
            <label className="block">
              <span className="mb-1.5 block text-[0.8125rem] font-medium">Бренд</span>
              <select className="field" value={v.brandId} onChange={(x) => set("brandId", x.target.value ? Number(x.target.value) : "")} aria-invalid={e.brandId ? true : undefined}>
                <option value="">Выберите…</option>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              {e.brandId && <span className="mt-1 block text-xs text-clay">{e.brandId}</span>}
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[0.8125rem] font-medium">Категория</span>
              <select className="field" value={v.categoryId} onChange={(x) => set("categoryId", x.target.value ? Number(x.target.value) : "")} aria-invalid={e.categoryId ? true : undefined}>
                <option value="">Выберите…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              {e.categoryId && <span className="mt-1 block text-xs text-clay">{e.categoryId}</span>}
            </label>
            <Text label="Адрес (slug)" hint="если пусто — из названия" value={v.slug} onChange={(x) => set("slug", x.target.value)} error={e.slug} placeholder="например babolat-rpm-team-125" />
            <Text label="Артикул товара" value={v.sku} onChange={(x) => set("sku", x.target.value)} error={e.sku} placeholder="Артикул производителя или EAN" />
          </div>
          <Localized name="tagline" label="Короткий слоган" value={v.tagline} />
          <Localized name="description" label="Описание" value={v.description} multiline rows={6} hint="Markdown: **жирный**, - списки" />
        </section>

        <section className="space-y-5 rounded-[10px] border border-line bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-medium">Варианты и склад</h2>
            <span className="text-sm text-ink-mute">Всего на складе: <span className="font-medium text-ink tabular">{totalStock}</span></span>
          </div>
          <label className="block max-w-md">
            <span className="mb-1.5 block text-[0.8125rem] font-medium">Варианты по</span>
            <select
              className="field"
              value={v.optionKey}
              onChange={(x) => {
                const key = x.target.value;
                setV((p) => ({ ...p, optionKey: key, variants: key ? p.variants : p.variants.slice(0, 1).map((r) => ({ ...r, optionValue: "" })) }));
              }}
            >
              {OPTION_KEYS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
            </select>
          </label>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-left text-xs uppercase tracking-[0.04em] text-ink-mute">
                <tr>
                  {v.optionKey && <th className="pb-2 pr-2 font-medium">Значение</th>}
                  <th className="pb-2 pr-2 font-medium">Артикул варианта</th>
                  <th className="pb-2 pr-2 font-medium">Своя цена (€)</th>
                  <th className="pb-2 pr-2 font-medium">Остаток</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {v.variants.map((r, i) => {
                  const upd = (k: keyof typeof r, val: string) => set("variants", v.variants.map((x, j) => (j === i ? { ...x, [k]: val } : x)));
                  return (
                    <tr key={r.id ?? `n${i}`}>
                      {v.optionKey && <td className="py-1 pr-2"><input className="field !py-2" value={r.optionValue} onChange={(x) => upd("optionValue", x.target.value)} aria-label="Значение варианта" placeholder={v.optionKey === "grip" ? "2" : v.optionKey === "pack" ? "4:tubes" : v.optionKey === "length" ? "reel" : "42"} /></td>}
                      <td className="py-1 pr-2"><input className="field !py-2 font-mono text-[0.8125rem]" value={r.sku} onChange={(x) => upd("sku", x.target.value)} aria-label="Артикул варианта" placeholder="авто" /></td>
                      <td className="py-1 pr-2"><input className="field !py-2" value={r.price} onChange={(x) => upd("price", x.target.value)} inputMode="decimal" aria-label="Своя цена" placeholder="—" /></td>
                      <td className="py-1 pr-2"><input className="field !w-24 !py-2" value={r.stock} onChange={(x) => upd("stock", x.target.value)} inputMode="numeric" aria-label="Остаток" /></td>
                      <td className="py-1 text-right">
                        {v.variants.length > 1 && (
                          <button type="button" onClick={() => set("variants", v.variants.filter((_, j) => j !== i))} className="rounded-[6px] p-2 text-ink-mute hover:bg-clay-soft hover:text-clay" aria-label="Удалить вариант">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {e.variants && <p className="text-sm text-clay">{e.variants}</p>}
          {v.optionKey && (
            <Button type="button" variant="outline" size="sm" onClick={() => set("variants", [...v.variants, { optionValue: "", sku: "", price: "", stock: "0" }])}>
              <Plus className="h-4 w-4" /> Добавить вариант
            </Button>
          )}
        </section>

        <section className="space-y-4 rounded-[10px] border border-line bg-paper p-5">
          <div>
            <h2 className="font-medium">Характеристики</h2>
            <p className="mt-0.5 text-[0.8125rem] text-ink-mute">Используются в фильтрах, таблице характеристик и сравнении. Числа сохраняются как числа; несколько значений разделяйте запятыми.</p>
          </div>
          <datalist id="attr-keys">{attributes.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</datalist>
          <div className="space-y-2">
            {v.specs.map((r, i) => {
              const meta = attrByKey.get(r.key);
              const upd = (k: "key" | "value", val: string) => set("specs", v.specs.map((x, j) => (j === i ? { ...x, [k]: val } : x)));
              return (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <input className="field !py-2 font-mono text-[0.8125rem]" list="attr-keys" value={r.key} onChange={(x) => upd("key", x.target.value)} aria-label="Ключ характеристики" placeholder="ключ" />
                    <span className="mt-0.5 block text-xs text-ink-mute">{meta ? `${meta.label}${meta.unit ? ` (${meta.unit})` : ""}` : r.key ? "Свой ключ — показывается как есть" : ""}</span>
                  </div>
                  <div className="min-w-0">
                    <input className="field !py-2" list={meta?.values.length ? `vals-${r.key}` : undefined} value={r.value} onChange={(x) => upd("value", x.target.value)} aria-label="Значение характеристики" />
                    {meta?.values.length ? (
                      <>
                        <datalist id={`vals-${r.key}`}>{meta.values.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</datalist>
                        <span className="mt-0.5 block truncate text-xs text-ink-mute">{meta.values.map((o) => o.v).join(" · ")}</span>
                      </>
                    ) : null}
                  </div>
                  <button type="button" onClick={() => set("specs", v.specs.filter((_, j) => j !== i))} className="rounded-[6px] p-2 text-ink-mute hover:bg-clay-soft hover:text-clay" aria-label="Удалить характеристику">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => set("specs", [...v.specs, { key: "", value: "" }])}>
            <Plus className="h-4 w-4" /> Добавить характеристику
          </Button>
        </section>
      </div>

      <div className="space-y-6">
        <section className="space-y-4 rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-medium">Статус</h2>
          <select className="field" value={v.status} onChange={(x) => set("status", x.target.value as ProductInput["status"])} aria-label="Статус">
            <option value="active">Активен — виден на сайте</option>
            <option value="draft">Черновик — скрыт</option>
            <option value="archived">В архиве — скрыт, остаётся в истории заказов</option>
          </select>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={v.featured} onChange={(x) => set("featured", x.target.checked)} className="h-4 w-4 accent-court-900" /> Показывать на главной</label>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={v.isNew} onChange={(x) => set("isNew", x.target.checked)} className="h-4 w-4 accent-court-900" /> Отметка «Новинка»</label>
          {v.isDemo && <p className="rounded-[8px] bg-optic-soft px-3 py-2 text-xs text-court-900">Демо-товар: фото, цена и остаток для примера. Замените или уберите в архив перед запуском.</p>}
        </section>
        <section className="space-y-4 rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-medium">Цены</h2>
          <Text label="Цена (€, с НДС)" hint="пусто = цена по запросу" value={v.price} onChange={(x) => set("price", x.target.value)} error={e.price} inputMode="decimal" placeholder="по запросу" />
          {!v.price.trim() && <p className="-mt-2 text-xs text-ink-soft">Без цены товар показывается как «Цена по запросу»: покупатели могут спросить о нём, но не могут купить онлайн.</p>}
          <Text label="Старая цена (€)" hint="показывается как скидка" value={v.compareAtPrice} onChange={(x) => set("compareAtPrice", x.target.value)} error={e.compareAtPrice} inputMode="decimal" placeholder="—" />
          {(isString || v.stringingPrice) && (
            <Text
              label="Цена для перетяжки (€ за ракетку)"
              hint="только струна, работа добавляется из Настроек"
              value={v.stringingPrice}
              onChange={(x) => set("stringingPrice", x.target.value)}
              error={e.stringingPrice}
              inputMode="decimal"
              placeholder={v.variants.some((r) => r.optionValue === "set") ? "цена комплекта" : "—"}
            />
          )}
          {isString && <p className="text-xs text-ink-soft">Клиенты могут выбрать эту струну при записи на перетяжку. Если пусто, берётся цена варианта «set»; струну, которая продаётся только бобинами, предложат, только если указать цену для перетяжки.</p>}
        </section>
        <section className="space-y-4 rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-medium">Цвет</h2>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Text label="Название цвета" value={v.colorName} onChange={(x) => set("colorName", x.target.value)} placeholder="например Aqua" />
            <label className="block">
              <span className="mb-1.5 block text-[0.8125rem] font-medium">Образец</span>
              <input type="color" value={v.colorHex || "#c2d14b"} onChange={(x) => set("colorHex", x.target.value)} className="h-[2.9rem] w-14 cursor-pointer rounded-[8px] border border-line-strong bg-paper p-1" aria-label="Образец цвета" />
            </label>
          </div>
          <Text label="Группа модели" hint="одинаковое значение = расцветки одной модели" value={v.styleGroup} onChange={(x) => set("styleGroup", x.target.value)} />
        </section>
        <div className="sticky bottom-4 flex gap-3 rounded-[10px] border border-line bg-paper/95 p-3 shadow-[0_10px_30px_-12px_rgb(22_41_31/0.3)] backdrop-blur">
          <Button type="submit" disabled={pending} className="flex-1">{pending ? "Сохраняем…" : v.id ? "Сохранить изменения" : "Создать товар"}</Button>
        </div>
      </div>
    </form>
  );
}
