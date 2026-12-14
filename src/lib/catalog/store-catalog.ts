/**
 * Products the store actually stocks, with the store's own photos (public/products/…).
 *
 * Strings: everything is read off the packaging in the store's photos (name, gauge, reel length,
 * colour, reference numbers, barcodes). Rackets: model, weight, grip sizes and quantities from the
 * store's stock list. No prices were supplied, so every product is created as active with price 0,
 * which the shop shows as "price on request" until someone enters a price in Admin → Products.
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
  /** What an earlier deployment seeded, where the store has since sent more (see StoreItem.previous). */
  before?: Partial<Pick<StoreProduct, "images" | "reelMetres" | "facts">>;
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

/**
 * Demo categories the store does not sell yet. The seed hides each of them once (see seedDatabase),
 * so the shop shows rackets and strings; an admin can show one again under Admin → Categories and it
 * stays visible.
 */
export const storeHiddenCategories = ["shoes", "apparel", "balls", "bags", "accessories", "junior"];

/**
 * The demo category texts and filters that no longer fit a store selling rackets and strings. The seed
 * applies each change once, and only where the value is still what the demo catalogue wrote.
 */
export const storeCategoryChanges: Record<string, { name?: LocalizedText; description?: LocalizedText; filters?: string[] }> = {
  "strings-grips": {
    name: { en: "Strings", nl: "Snaren", de: "Saiten", fr: "Cordages", ru: "Струны" },
    description: {
      en: "Strings from Babolat, Luxilon, Solinco, Yonex and more. We string the one you choose into your racket.",
      nl: "Snaren van Babolat, Luxilon, Solinco, Yonex en meer. Wij spannen de snaar die je kiest in je racket.",
      de: "Saiten von Babolat, Luxilon, Solinco, Yonex und weiteren Marken. Wir besaiten Ihren Schläger mit der Saite Ihrer Wahl.",
      fr: "Cordages Babolat, Luxilon, Solinco, Yonex et d’autres marques. Nous posons celui que vous choisissez sur votre raquette.",
      ru: "Струны Babolat, Luxilon, Solinco, Yonex и других брендов. Натянем выбранную струну на вашу ракетку.",
    },
    filters: ["material", "gauge", "colorFamily", "productType", "feel"],
  },
  rackets: { filters: ["headSize", "weight", "grip", "colorFamily", "balanceType", "stringPattern", "level"] },
};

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
    // Photo sent later; label: 125/17, 200 m, Black, made in France, ref 243101, EAN 3324921177717.
    slug: "babolat-rpm-blast-125", sku: "BABOLAT-RPM-BLAST-125", name: "Babolat RPM Blast 1.25", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431", reelMetres: 200,
    facts: { madeIn: "France", reference: "243101", ean: "3324921177717" },
    images: img("babolat-rpm-blast-125"), match: ["rpmblast125"],
    before: { images: [], reelMetres: undefined, facts: {} },
  },
  {
    // Photo sent later; label: 1.30/16, 200 m, Black, made in France. Its barcode is the 1.25 one, so no EAN here.
    slug: "babolat-rpm-blast-130", sku: "BABOLAT-RPM-BLAST-130", name: "Babolat RPM Blast 1.30", brand: "babolat", category: "strings",
    specs: { productType: "string", material: "polyester", gauge: "1.30", colorFamily: "black" },
    colorName: "Black", colorHex: "#2e3431", reelMetres: 200,
    facts: { madeIn: "France" },
    images: img("babolat-rpm-blast-130"), match: ["rpmblast130"],
    before: { images: [], reelMetres: undefined, facts: {} },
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

// ─── Rackets ────────────────────────────────────────────────────────────────

/**
 * Rackets in stock, from the store's list (model, weight, grip size, quantity) and its photos.
 * No prices were supplied: they are shown as "price on request", with the grip sizes in stock.
 * Head size is given only where the name or the frame print in the photo states it.
 */
export type StoreRacket = {
  slug: string;
  name: string;
  brand: string;
  weight: number;
  headSize?: number;
  colorFamily?: string;
  colorName?: string;
  colorHex?: string;
  /** Grip size ("0"…"4") → rackets in stock. */
  grips: Record<string, number>;
  images: string[];
  match: string[];
  /** What an earlier deployment seeded, where the store has since sent more (see StoreItem.previous). */
  before?: Partial<Pick<StoreRacket, "images" | "headSize" | "colorFamily">>;
};

const rk = (set: string, views: number[]) => views.map((n) => `/products/rackets/${set}/${n}.webp`);
const ALL5 = [1, 2, 3, 4, 5];

export const storeRackets: StoreRacket[] = [
  // Photos of the Pure Aero (305 g) frame; the 285 g and 270 g models share its colours.
  { slug: "babolat-pure-aero-305", name: "Babolat Pure Aero (305 g)", brand: "babolat", weight: 305, colorFamily: "yellow", colorName: "Grey / Yellow", colorHex: "#c9d22e", grips: { "4": 1 }, images: rk("babolat-pure-aero", ALL5), match: ["pureaero305"] },
  { slug: "babolat-pure-aero-285", name: "Babolat Pure Aero (285 g)", brand: "babolat", weight: 285, colorFamily: "yellow", colorName: "Grey / Yellow", colorHex: "#c9d22e", grips: { "1": 1 }, images: rk("babolat-pure-aero", ALL5), match: ["pureaero285"] },
  { slug: "babolat-pure-aero-270", name: "Babolat Pure Aero (270 g)", brand: "babolat", weight: 270, colorFamily: "yellow", colorName: "Grey / Yellow", colorHex: "#c9d22e", grips: { "0": 1 }, images: rk("babolat-pure-aero", ALL5), match: ["pureaero270"] },
  // Frame print in the photo: 300 g, 645 cm² (100 in²).
  { slug: "babolat-pure-drive-300", name: "Babolat Pure Drive (300 g)", brand: "babolat", weight: 300, headSize: 100, colorFamily: "blue", colorName: "Blue", colorHex: "#3b5f9e", grips: { "2": 2 }, images: rk("babolat-pure-drive", ALL5), match: ["puredrive300"] },
  // Photos of the 285 g frame (white grip, "TEAM" on the throat; frame print 285 g, 645 cm²), sent with the LE
  // photos. They replace the 300 g photos this model showed at first.
  {
    slug: "babolat-pure-drive-285", name: "Babolat Pure Drive (285 g)", brand: "babolat", weight: 285, headSize: 100, colorFamily: "blue", colorName: "Blue", colorHex: "#3b5f9e", grips: { "1": 1, "2": 1 },
    images: rk("babolat-pure-drive-team", ALL5), match: ["puredrive285"],
    before: { images: rk("babolat-pure-drive", [1, 2, 5]), headSize: undefined },
  },
  // Limited edition, photos sent later (300 g: black grip, frame print 300 g, 645 cm²; 285 g: as above).
  // The list named grip 3 of the 300 g twice (1 + 2 rackets): added up.
  {
    slug: "babolat-pure-drive-le-300", name: "Babolat Pure Drive LE (300 g)", brand: "babolat", weight: 300, headSize: 100, colorFamily: "blue", colorName: "Blue", colorHex: "#3b5f9e", grips: { "3": 3 },
    images: rk("babolat-pure-drive-le", ALL5), match: ["puredrivele300"],
    before: { images: [], headSize: undefined, colorFamily: undefined },
  },
  {
    slug: "babolat-pure-drive-le-285", name: "Babolat Pure Drive LE (285 g)", brand: "babolat", weight: 285, headSize: 100, colorFamily: "blue", colorName: "Blue", colorHex: "#3b5f9e", grips: { "1": 3, "2": 1 },
    images: rk("babolat-pure-drive-team", ALL5), match: ["puredrivele285"],
    before: { images: [], headSize: undefined, colorFamily: undefined },
  },
  // Frame print in the photo: 270 g, 660 cm² (102 in²).
  { slug: "babolat-evo-drive-270", name: "Babolat Evo Drive (270 g)", brand: "babolat", weight: 270, headSize: 102, colorFamily: "blue", colorName: "Light blue", colorHex: "#8fb3bd", grips: { "1": 2 }, images: rk("babolat-evo-drive", [1, 2, 3, 4, 5, 6]), match: ["evodrive270", "driveevo270"] },
  // Frame print in the photo: 255 g, 670 cm² (104 in²). The first photos (on black) were replaced by the store's better ones.
  {
    slug: "babolat-evo-drive-lite-255", name: "Babolat Evo Drive Lite (255 g)", brand: "babolat", weight: 255, headSize: 104, colorFamily: "blue", colorName: "Light blue", colorHex: "#8fb3bd", grips: { "0": 2 },
    images: rk("babolat-evo-drive-lite-v2", [1, 2, 3, 4, 5, 6]), match: ["evodrivelite", "driveevolite"],
    before: { images: rk("babolat-evo-drive-lite", ALL5), headSize: undefined },
  },
  { slug: "wilson-ultra-100l-280", name: "Wilson Ultra 100L (280 g)", brand: "wilson", weight: 280, headSize: 100, colorFamily: "blue", colorName: "Blue", colorHex: "#2f5fd0", grips: { "1": 1 }, images: rk("wilson-ultra-100l", [1, 2, 3, 4, 5, 6]), match: ["ultra100l"] },
  { slug: "wilson-blade-305", name: "Wilson Blade (305 g)", brand: "wilson", weight: 305, colorFamily: "green", colorName: "Green", colorHex: "#1f6b5c", grips: { "3": 2 }, images: rk("wilson-blade", [1, 2, 3, 4, 5, 6]), match: ["blade305"] },
  { slug: "wilson-redline-305", name: "Wilson Redline (305 g)", brand: "wilson", weight: 305, colorFamily: "red", colorName: "Red", colorHex: "#e0402a", grips: { "3": 2 }, images: rk("wilson-redline", [1, 2, 3, 4]), match: ["redline305"] },
  // Same colours as the 305 g: only the whole-racket photos.
  { slug: "wilson-redline-100-300", name: "Wilson Redline 100 (300 g)", brand: "wilson", weight: 300, headSize: 100, colorFamily: "red", colorName: "Red", colorHex: "#e0402a", grips: { "2": 1 }, images: rk("wilson-redline", [1, 2]), match: ["redline100"] },
  { slug: "head-extreme-mp-300", name: "HEAD Extreme MP 100 (300 g)", brand: "head", weight: 300, headSize: 100, colorFamily: "yellow", colorName: "Lime", colorHex: "#c6e03a", grips: { "2": 2 }, images: rk("head-extreme-mp", [1, 2, 3, 4, 5, 6]), match: ["extrememp"] },
  { slug: "yonex-ezone-105-275", name: "Yonex EZONE 105 (275 g)", brand: "yonex", weight: 275, headSize: 105, colorFamily: "blue", colorName: "Blast Blue", colorHex: "#2f63c8", grips: { "1": 2 }, images: rk("yonex-ezone-105", [1, 2, 3, 4]), match: ["ezone105"] },
  { slug: "yonex-vcore-300", name: "Yonex VCORE (300 g)", brand: "yonex", weight: 300, colorFamily: "red", colorName: "Red", colorHex: "#d8333a", grips: { "2": 1 }, images: rk("yonex-vcore", ALL5), match: ["vcore300", "vcore100"] },
];

const RACKET: L5 = { en: "Tennis racket", nl: "Tennisracket", de: "Tennisschläger", fr: "Raquette de tennis", ru: "Теннисная ракетка" };

/** "Tennis racket · 300 g · 100 in²". */
export function racketTagline(r: StoreRacket): LocalizedText {
  const out = {} as L5;
  for (const l of Object.keys(RACKET) as (keyof L5)[]) {
    out[l] = [RACKET[l], `${r.weight} ${l === "ru" ? "г" : "g"}`, r.headSize ? `${r.headSize} in²` : ""].filter(Boolean).join(" · ");
  }
  return out;
}

/** Description from the facts we have: model, weight, head size where known. */
export function racketDescription(r: StoreRacket): LocalizedText {
  const h = r.headSize;
  return {
    en: `${r.name}: tennis racket, ${r.weight} g${h ? `, head size ${h} in²` : ""}. The grip sizes in stock are shown on this page. We string it with the string of your choice: pick one when you book a restring.`,
    nl: `${r.name}: tennisracket, ${r.weight} g${h ? `, kopgrootte ${h} in²` : ""}. De gripmaten op voorraad staan op deze pagina. Wij bespannen hem met de snaar van je keuze: kies er een wanneer je een bespanning boekt.`,
    de: `${r.name}: Tennisschläger, ${r.weight} g${h ? `, Kopfgröße ${h} in²` : ""}. Die vorrätigen Griffstärken finden Sie auf dieser Seite. Wir bespannen ihn mit der Saite Ihrer Wahl: wählen Sie sie bei der Buchung einer Bespannung.`,
    fr: `${r.name} : raquette de tennis, ${r.weight} g${h ? `, tamis ${h} in²` : ""}. Les tailles de manche en stock sont indiquées sur cette page. Nous la cordons avec le cordage de votre choix : choisissez-le en réservant un cordage.`,
    ru: `${r.name}: теннисная ракетка, ${r.weight} г${h ? `, размер головы ${h} in²` : ""}. Размеры ручки в наличии указаны на этой странице. Натянем струну на ваш выбор: выберите её при заказе перетяжки.`,
  };
}

// ─── What the seed inserts ──────────────────────────────────────────────────

/** One store product in the shape the seed inserts (strings and rackets alike). */
export type StoreItem = {
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  specs: Record<string, SpecValue>;
  colorName: string | null;
  colorHex: string | null;
  styleGroup: string | null;
  tagline: LocalizedText;
  description: LocalizedText;
  optionKey: string;
  variants: { sku: string; value: string; stock: number }[];
  images: string[];
  match: string[];
  ean?: string;
  /**
   * What an earlier deployment seeded, where the store has since sent more (photos, label details).
   * A product that still shows exactly the old photos gets the new set, and the same for its specs,
   * tagline and description; rows elsewhere that still show an old photo get the new one in its place.
   * Anything changed in the admin is left alone.
   */
  previous?: { images: string[]; specs: Record<string, SpecValue>; tagline: LocalizedText; description: LocalizedText };
  /** Order in listings: strings first, then rackets. */
  position: number;
};

function racketSpecs(r: StoreRacket): Record<string, SpecValue> {
  const specs: Record<string, SpecValue> = { productType: "racket", weight: r.weight };
  if (r.headSize) specs.headSize = r.headSize;
  if (r.colorFamily) specs.colorFamily = r.colorFamily;
  return specs;
}

export function storeItems(): StoreItem[] {
  const strings: StoreItem[] = storeProducts.map((p, i) => ({
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    category: p.category,
    specs: p.specs,
    colorName: p.colorName,
    colorHex: p.colorHex,
    styleGroup: p.styleGroup ?? null,
    tagline: storeTagline(p),
    description: storeDescription(p),
    optionKey: "length",
    variants: [{ sku: `${p.sku}-reel`, value: "reel", stock: 0 }],
    images: p.images,
    match: p.match ?? [],
    ean: p.facts.ean,
    previous: p.before && (() => {
      const old = { ...p, ...p.before };
      return { images: old.images, specs: old.specs, tagline: storeTagline(old), description: storeDescription(old) };
    })(),
    position: 200 + i,
  }));
  const rackets: StoreItem[] = storeRackets.map((r, i) => {
    const sku = r.slug.toUpperCase();
    const old = r.before && { ...r, ...r.before };
    return {
      slug: r.slug,
      sku,
      name: r.name,
      brand: r.brand,
      category: "rackets",
      specs: racketSpecs(r),
      colorName: r.colorName ?? null,
      colorHex: r.colorHex ?? null,
      styleGroup: null,
      tagline: racketTagline(r),
      description: racketDescription(r),
      optionKey: "grip",
      variants: Object.entries(r.grips)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([grip, stock]) => ({ sku: `${sku}-L${grip}`, value: grip, stock })),
      images: r.images,
      match: r.match,
      previous: old && { images: old.images, specs: racketSpecs(old), tagline: racketTagline(old), description: racketDescription(old) },
      position: 300 + i,
    };
  });
  return [...strings, ...rackets];
}
