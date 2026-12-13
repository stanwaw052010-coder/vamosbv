/**
 * Products the store actually stocks, with the store's own photos (public/products/…).
 *
 * Everything here is read off the packaging in the store's photos: name, gauge, reel length,
 * colour, reference numbers and barcodes. Prices and stock were not supplied, so every product is
 * created as a draft with no price: it stays hidden from the shop until someone enters a price
 * and stock in Admin → Products and sets it to Active.
 *
 * Seeding is idempotent (matched by slug), so products an admin has edited are never overwritten.
 * A product that an admin already created by hand is recognised by its SKU or by `match` (name keys)
 * and only gets the photo from here; it is not added a second time.
 */
import type { LocalizedText } from "@/lib/i18n/config";
import type { SpecValue } from "@/lib/db/schema";

export type StoreBrand = { slug: string; name: string };
export type StoreProduct = {
  slug: string;
  /** EAN or the maker's article number when the label shows one. */
  sku: string;
  name: string;
  brand: string;
  category: string;
  specs: Record<string, SpecValue>;
  colorName: string;
  colorHex: string;
  styleGroup?: string;
  /** Reel length in metres, when printed on the label. */
  reelMetres?: number;
  facts: { profile?: "round"; madeIn?: "France" | "Germany" | "Taiwan"; labelWords?: string; reference?: string; ean?: string };
  /** Photos in public/; empty when the store has not supplied one yet. */
  images: string[];
  /**
   * Name keys (lower-case letters and digits only, e.g. "rpmblast125") that identify the same string in a
   * product an admin entered by hand, e.g. "BABOLAT RPM BLAST 1.25".
   */
  match?: string[];
};

export const storeBrands: StoreBrand[] = [
  { slug: "luxilon", name: "Luxilon" },
  { slug: "babolat", name: "Babolat" },
  { slug: "solinco", name: "Solinco" },
  { slug: "yonex", name: "Yonex" },
  { slug: "signum-pro", name: "Signum Pro" },
  { slug: "head", name: "HEAD" },
  { slug: "wilson", name: "Wilson" },
  { slug: "tecnifibre", name: "Tecnifibre" },
];

const img = (slug: string) => [`/products/strings/${slug}.webp`];

export const storeProducts: StoreProduct[] = [
  {
    slug: "luxilon-alu-power-130", sku: "LUXILON-ALU-POWER-130", name: "Luxilon Alu Power 1.30", brand: "luxilon", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.30", colorFamily: "grey" },
    colorName: "Silver", colorHex: "#a9adab",
    facts: { labelWords: "Big Banger" },
    images: img("luxilon-alu-power-130"),
  },
  {
    slug: "babolat-rpm-team-125-black", sku: "3324921178196", name: "Babolat RPM Team 1.25", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431", reelMetres: 200,
    facts: { madeIn: "France", reference: "243108", ean: "3324921178196" },
    images: img("babolat-rpm-team-125-black"),
  },
  {
    slug: "solinco-hyper-g-round-125", sku: "812753016852", name: "Solinco Hyper-G Round 1.25", brand: "solinco", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "green" },
    colorName: "Green", colorHex: "#5ccf3a", reelMetres: 200,
    facts: { profile: "round", reference: "1920551", ean: "812753016852" },
    images: img("solinco-hyper-g-round-125"),
  },
  {
    slug: "solinco-mach-10-125", sku: "812753017347", name: "Solinco Mach-10 1.25", brand: "solinco", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "blue" },
    colorName: "Aqua", colorHex: "#3fb7d3", reelMetres: 200,
    facts: { reference: "1920603", ean: "812753017347" },
    images: img("solinco-mach-10-125"),
  },
  {
    slug: "babolat-xalt-130-white", sku: "3324922085769", name: "Babolat Xalt 1.30", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "multifilament", gauge: "1.30", colorFamily: "white" },
    colorName: "White", colorHex: "#f1efe8", reelMetres: 200,
    facts: { reference: "243150", ean: "3324922085769" },
    images: img("babolat-xalt-130-white"),
  },
  {
    slug: "yonex-polytour-spin-125", sku: "YONEX-POLYTOUR-SPIN-125", name: "Yonex Poly Tour Spin 1.25", brand: "yonex", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431",
    facts: { labelWords: "Spin" },
    images: img("yonex-polytour-spin-125"),
  },
  {
    slug: "yonex-polytour-pro-125-navy", sku: "YONEX-POLYTOUR-PRO-125-NAVY", name: "Yonex Poly Tour Pro 1.25", brand: "yonex", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "blue" },
    colorName: "Navy", colorHex: "#27306b", styleGroup: "yonex-polytour-pro-125",
    facts: { labelWords: "Comfort" },
    images: img("yonex-polytour-pro-125-navy"),
  },
  {
    slug: "yonex-polytour-pro-125-yellow", sku: "YONEX-POLYTOUR-PRO-125-YELLOW", name: "Yonex Poly Tour Pro 1.25", brand: "yonex", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "yellow" },
    colorName: "Yellow", colorHex: "#e3ea2c", styleGroup: "yonex-polytour-pro-125",
    facts: { labelWords: "Comfort" },
    images: img("yonex-polytour-pro-125-yellow"),
  },
  {
    slug: "signum-pro-poly-plasma-128", sku: "4013001104901", name: "Signum Pro Poly Plasma 1.28", brand: "signum-pro", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.28", colorFamily: "orange" },
    colorName: "Orange", colorHex: "#e07a2f", reelMetres: 200,
    facts: { madeIn: "Germany", labelWords: "High-Tech Co-polyester", ean: "4013001104901" },
    images: img("signum-pro-poly-plasma-128"),
  },
  // Added December 2026 from the store's photos (labels read off the reels).
  {
    slug: "head-hawk-touch-130", sku: "HEAD-HAWK-TOUCH-130", name: "HEAD Hawk Touch 1.30", brand: "head", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.30", colorFamily: "grey" },
    colorName: "Anthracite", colorHex: "#4a4f52", reelMetres: 200,
    facts: { labelWords: "Monofilament · Control · Touch" },
    images: img("head-hawk-touch-130"), match: ["hawktouch130"],
  },
  {
    slug: "head-lynx-tour-125", sku: "HEAD-LYNX-TOUR-125", name: "HEAD Lynx Tour 1.25", brand: "head", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e2b29", reelMetres: 200,
    facts: { labelWords: "Monofilament · Control · Spin" },
    images: img("head-lynx-tour-125"), match: ["lynxtour125"],
  },
  {
    slug: "solinco-confidential-125-pink", sku: "812753017897", name: "Solinco Confidential 1.25", brand: "solinco", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "pink" },
    colorName: "Pink", colorHex: "#e0408f", reelMetres: 200,
    facts: { madeIn: "Taiwan", labelWords: "Soft · Maximum Power · Spin", reference: "1920658", ean: "812753017897" },
    images: img("solinco-confidential-125-pink"), match: ["confidential125", "confidental125"],
  },
  {
    slug: "babolat-rpm-power-125-electric-blue", sku: "3324921861838", name: "Babolat RPM Power 1.25", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "blue" },
    colorName: "Electric Blue", colorHex: "#2a4fb0", reelMetres: 200,
    facts: { reference: "243139", ean: "3324921861838" },
    images: img("babolat-rpm-power-125-electric-blue"), match: ["rpmpower125"],
  },
  {
    // No photo supplied yet: upload one in Admin → Products.
    slug: "babolat-rpm-blast-125", sku: "BABOLAT-RPM-BLAST-125", name: "Babolat RPM Blast 1.25", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431",
    facts: {},
    images: [], match: ["rpmblast125"],
  },
  {
    // No photo supplied yet: upload one in Admin → Products.
    slug: "babolat-rpm-blast-130", sku: "BABOLAT-RPM-BLAST-130", name: "Babolat RPM Blast 1.30", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.30", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431",
    facts: {},
    images: [], match: ["rpmblast130"],
  },
  {
    slug: "tecnifibre-x-one-biphase-130", sku: "TECNIFIBRE-X-ONE-BIPHASE-130", name: "Tecnifibre X-One Biphase 1.30", brand: "tecnifibre", category: "strings",
    specs: { productType: "string", material: "multifilament", gauge: "1.30", colorFamily: "white" },
    colorName: "Natural", colorHex: "#ece5cf", reelMetres: 200,
    facts: { madeIn: "France", labelWords: "Comfort & Touch" },
    images: img("tecnifibre-x-one-biphase-130"), match: ["xonebiphase130", "xone130"],
  },
  {
    slug: "wilson-sensation-comfort-130", sku: "WILSON-SENSATION-COMFORT-130", name: "Wilson Sensation Comfort 1.30", brand: "wilson", category: "strings",
    specs: { productType: "string", material: "multifilament", gauge: "1.30", colorFamily: "white" },
    colorName: "Natural", colorHex: "#ece8d2", reelMetres: 200,
    facts: { labelWords: "Comfort" },
    images: img("wilson-sensation-comfort-130"), match: ["sensationcomfort130", "sensation130"],
  },
];

type L5 = Record<"en" | "nl" | "de" | "fr" | "ru", string>;
const MATERIAL: Record<string, L5> = {
  polyester: { en: "Polyester string", nl: "Polyester snaar", de: "Polyestersaite", fr: "Cordage polyester", ru: "Полиэстеровая струна" },
  multifilament: { en: "Multifilament string", nl: "Multifilament snaar", de: "Multifilamentsaite", fr: "Cordage multifilament", ru: "Мультифиламентная струна" },
};
const REEL: L5 = { en: "reel", nl: "rol", de: "Rolle", fr: "bobine", ru: "бобина" };

/** Short factual line, e.g. "Polyester string · 1.25 mm · 200 m reel". */
export function storeTagline(p: StoreProduct): LocalizedText {
  const out = {} as L5;
  for (const l of Object.keys(REEL) as (keyof L5)[]) {
    const parts = [MATERIAL[String(p.specs.material)]?.[l] ?? "", `${String(p.specs.gauge).replace(".", l === "en" ? "." : ",")} mm`];
    if (p.reelMetres) parts.push(`${p.reelMetres} m ${REEL[l]}`);
    out[l] = parts.filter(Boolean).join(" · ");
  }
  return out;
}

/** Description built only from what the packaging states. */
export function storeDescription(p: StoreProduct): LocalizedText {
  const g = String(p.specs.gauge);
  const gc = g.replace(".", ",");
  const f = p.facts;
  const reel = p.reelMetres;
  const ref = [f.reference && `ref. ${f.reference}`, f.ean && `EAN ${f.ean}`].filter(Boolean).join(" · ");
  const color = p.colorName;
  const en = [
    `${p.name}: ${MATERIAL[String(p.specs.material)].en.toLowerCase()} in ${g} mm${f.profile === "round" ? ", round profile" : ""}, colour ${color.toLowerCase()}.`,
    reel ? `Sold as a ${reel} m reel.` : "Sold as a reel.",
    f.madeIn ? `Made in ${f.madeIn}.` : "",
    f.labelWords ? `Printed on the label: “${f.labelWords}”.` : "",
    ref ? `${ref}.` : "",
    "We can string your racket with it: choose it when you book a restring.",
  ];
  const nlColor: Record<string, string> = { Silver: "zilver", Black: "zwart", Green: "groen", Aqua: "aqua", White: "wit", Navy: "marineblauw", Yellow: "geel", Orange: "oranje", Anthracite: "antraciet", Pink: "roze", "Electric Blue": "elektrisch blauw", Natural: "naturel" };
  const deColor: Record<string, string> = { Silver: "Silber", Black: "Schwarz", Green: "Grün", Aqua: "Aqua", White: "Weiß", Navy: "Marineblau", Yellow: "Gelb", Orange: "Orange", Anthracite: "Anthrazit", Pink: "Pink", "Electric Blue": "Electric Blue", Natural: "Natur" };
  const frColor: Record<string, string> = { Silver: "argent", Black: "noir", Green: "vert", Aqua: "aqua", White: "blanc", Navy: "bleu marine", Yellow: "jaune", Orange: "orange", Anthracite: "anthracite", Pink: "rose", "Electric Blue": "bleu électrique", Natural: "naturel" };
  const ruColor: Record<string, string> = { Silver: "серебристый", Black: "чёрный", Green: "зелёный", Aqua: "бирюзовый", White: "белый", Navy: "тёмно-синий", Yellow: "жёлтый", Orange: "оранжевый", Anthracite: "антрацитовый", Pink: "розовый", "Electric Blue": "ярко-синий", Natural: "натуральный" };
  const madeIn = {
    France: { en: "France", nl: "Frankrijk", de: "Frankreich", fr: "France", ru: "во Франции" },
    Germany: { en: "Germany", nl: "Duitsland", de: "Deutschland", fr: "Allemagne", ru: "в Германии" },
    Taiwan: { en: "Taiwan", nl: "Taiwan", de: "Taiwan", fr: "Taïwan", ru: "на Тайване" },
  } as const;
  const m = String(p.specs.material);
  const nl = [
    `${p.name}: ${MATERIAL[m].nl.toLowerCase()} van ${gc} mm${f.profile === "round" ? ", rond profiel" : ""}, kleur ${nlColor[color]}.`,
    reel ? `Geleverd op een rol van ${reel} m.` : "Geleverd op rol.",
    f.madeIn ? `Gemaakt in ${madeIn[f.madeIn].nl}.` : "",
    f.labelWords ? `Op het label: “${f.labelWords}”.` : "",
    ref ? `${ref}.` : "",
    "Wij bespannen je racket ermee: kies deze snaar wanneer je een bespanning boekt.",
  ];
  const de = [
    `${p.name}: ${MATERIAL[m].de} in ${gc} mm${f.profile === "round" ? ", runder Querschnitt" : ""}, Farbe ${deColor[color]}.`,
    reel ? `Als ${reel}-m-Rolle erhältlich.` : "Als Rolle erhältlich.",
    f.madeIn ? `Hergestellt in ${madeIn[f.madeIn].de}.` : "",
    f.labelWords ? `Auf dem Etikett: „${f.labelWords}“.` : "",
    ref ? `${ref.replace("ref.", "Art.")}.` : "",
    "Wir bespannen Ihren Schläger damit: wählen Sie diese Saite bei der Buchung einer Bespannung.",
  ];
  const fr = [
    `${p.name} : ${MATERIAL[m].fr.toLowerCase()} en ${gc} mm${f.profile === "round" ? ", profil rond" : ""}, coloris ${frColor[color]}.`,
    reel ? `Vendu en bobine de ${reel} m.` : "Vendu en bobine.",
    f.madeIn ? `Fabriqué en ${madeIn[f.madeIn].fr}.` : "",
    f.labelWords ? `Sur l’étiquette : « ${f.labelWords} ».` : "",
    ref ? `${ref.replace("ref.", "réf.")}.` : "",
    "Nous pouvons corder votre raquette avec : choisissez-le en réservant un cordage.",
  ];
  const ru = [
    `${p.name}: ${MATERIAL[m].ru.toLowerCase()} ${gc} мм${f.profile === "round" ? ", круглый профиль" : ""}, цвет ${ruColor[color]}.`,
    reel ? `Бобина ${reel} м.` : "Продаётся в бобине.",
    f.madeIn ? `Произведено ${madeIn[f.madeIn].ru}.` : "",
    f.labelWords ? `На этикетке: «${f.labelWords}».` : "",
    ref ? `${ref.replace("ref.", "арт.")}.` : "",
    "Натянем этой струной вашу ракетку: выберите её при заказе перетяжки.",
  ];
  const j = (a: string[]) => a.filter(Boolean).join(" ");
  return { en: j(en), nl: j(nl), de: j(de), fr: j(fr), ru: j(ru) };
}
