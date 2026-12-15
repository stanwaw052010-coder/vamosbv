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
 * Demo categories the store does not sell yet. The seed hides each of them once (see seedDatabase);
 * an admin can show one again under Admin → Categories and it stays visible. (Shoes and accessories
 * were on this list until the store added its own; see storeShownCategories.)
 */
export const storeHiddenCategories = ["apparel", "balls", "bags", "junior"];

/**
 * Hidden categories the store now sells (shoes, accessories): the seed shows each of them again once,
 * so a category an admin hides afterwards stays hidden.
 */
export const storeShownCategories = ["shoes", "accessories"];

/**
 * Demo category texts that would promise more than the store sells (caps, socks, shoes "for every
 * court"). Replaced on every seed, but only while the text is still the demo one or an earlier text
 * of ours (`previous`), so admin edits stay.
 */
export const storeCategoryTexts: Record<string, { description: LocalizedText; previous?: LocalizedText[] }> = {
  shoes: {
    description: {
      en: "Tennis shoes. The sizes in stock are shown on each model's page.",
      nl: "Tennisschoenen. De maten op voorraad staan op de pagina van elk model.",
      de: "Tennisschuhe. Die vorrätigen Größen stehen auf der Seite des jeweiligen Modells.",
      fr: "Chaussures de tennis. Les pointures en stock sont indiquées sur la page de chaque modèle.",
      ru: "Теннисные кроссовки. Размеры в наличии указаны на странице каждой модели.",
    },
  },
  accessories: {
    description: {
      en: "Overgrips, replacement grips and vibration dampeners from HEAD, Wilson and Babolat.",
      nl: "Overgrips, basisgrips en trillingsdempers van HEAD, Wilson en Babolat.",
      de: "Overgrips, Basisbänder und Vibrationsdämpfer von HEAD, Wilson und Babolat.",
      fr: "Surgrips, grips de base et antivibrateurs HEAD, Wilson et Babolat.",
      ru: "Овергрипы, базовые намотки и виброгасители HEAD, Wilson и Babolat.",
    },
    previous: [
      {
        en: "Overgrips and vibration dampeners from HEAD, Wilson and Babolat.",
        nl: "Overgrips en trillingsdempers van HEAD, Wilson en Babolat.",
        de: "Overgrips und Vibrationsdämpfer von HEAD, Wilson und Babolat.",
        fr: "Surgrips et antivibrateurs HEAD, Wilson et Babolat.",
        ru: "Овергрипы и виброгасители HEAD, Wilson и Babolat.",
      },
    ],
  },
};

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
    // Sharper photo sent later (reel on black, put on white); new file name so caches drop the old one.
    slug: "wilson-sensation-comfort-130", sku: "WILSON-SENSATION-COMFORT-130", name: "Wilson Sensation Comfort 1.30", brand: "wilson", category: "strings",
    specs: { productType: "string", material: "multifilament", gauge: "1.30", colorFamily: "white" },
    colorName: "Natural", colorHex: "#ece8d2", reelMetres: 200,
    facts: { labelWords: "Comfort" },
    images: img("wilson-sensation-comfort-130-v2"), match: ["sensationcomfort130", "sensation130"],
    before: { images: img("wilson-sensation-comfort-130") },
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
 * Prices: the store's price list of 15 December 2026 (`racketPrices`); a racket without one is shown as
 * "price on request". The grip sizes in stock are shown on each racket's page.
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
  /** Limited edition, by the name printed on the frame ("Spectra Edition"): a line in the description. */
  edition?: string;
  /** Price in euro cents, VAT included, as the store sent it. Without it: "price on request". */
  price?: number;
  /** What an earlier deployment seeded, where the store has since sent more (see StoreItem.previous). */
  before?: Partial<Pick<StoreRacket, "images" | "headSize" | "colorFamily" | "name" | "colorName" | "colorHex" | "edition">>;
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
  // Limited edition: the store says its LE rackets are the Spectra. Photos of the Spectra frame (iridescent
  // navy, blue, gold and pink; "PURE DRIVE" on the throat, "SPECTRA EDITION" on the shaft, frame print 300 g,
  // 645 cm²), shown on the 285 g too. They replace the photos of the regular blue Pure Drive these two showed
  // before (and its name and colour). The list named grip 3 of the 300 g twice (1 + 2 rackets): added up.
  {
    slug: "babolat-pure-drive-le-300", name: "Babolat Pure Drive Spectra LE (300 g)", brand: "babolat", weight: 300, headSize: 100, colorFamily: "blue", colorName: "Spectra", colorHex: "#2b3a6e", grips: { "3": 3 },
    images: rk("babolat-pure-drive-spectra", [1, 2, 3, 4]), match: ["puredrivele300", "spectra300"], edition: "Spectra Edition",
    before: { images: rk("babolat-pure-drive-le", ALL5), name: "Babolat Pure Drive LE (300 g)", colorName: "Blue", colorHex: "#3b5f9e", edition: undefined },
  },
  {
    slug: "babolat-pure-drive-le-285", name: "Babolat Pure Drive Spectra LE (285 g)", brand: "babolat", weight: 285, headSize: 100, colorFamily: "blue", colorName: "Spectra", colorHex: "#2b3a6e", grips: { "1": 3, "2": 1 },
    images: rk("babolat-pure-drive-spectra", [1, 2, 3, 4]), match: ["puredrivele285", "spectra285"], edition: "Spectra Edition",
    before: { images: rk("babolat-pure-drive-team", ALL5), name: "Babolat Pure Drive LE (285 g)", colorName: "Blue", colorHex: "#3b5f9e", edition: undefined },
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
  // The store first sent photos of the previous Blade (dark green, black grip) by mistake; these are the
  // racket it sells: jade green frame and grip, "BLADE" on the shaft, grip sticker 3 | 4 3/8 (L3).
  {
    slug: "wilson-blade-305", name: "Wilson Blade (305 g)", brand: "wilson", weight: 305, colorFamily: "green", colorName: "Green", colorHex: "#1f9474", grips: { "3": 2 },
    images: rk("wilson-blade-v2", ALL5), match: ["blade305"],
    before: { images: rk("wilson-blade", [1, 2, 3, 4, 5, 6]), colorHex: "#1f6b5c" },
  },
  { slug: "wilson-redline-305", name: "Wilson Redline (305 g)", brand: "wilson", weight: 305, colorFamily: "red", colorName: "Red", colorHex: "#e0402a", grips: { "3": 2 }, images: rk("wilson-redline", [1, 2, 3, 4]), match: ["redline305"] },
  // Same colours as the 305 g: only the whole-racket photos.
  { slug: "wilson-redline-100-300", name: "Wilson Redline 100 (300 g)", brand: "wilson", weight: 300, headSize: 100, colorFamily: "red", colorName: "Red", colorHex: "#e0402a", grips: { "2": 1 }, images: rk("wilson-redline", [1, 2]), match: ["redline100"] },
  { slug: "head-extreme-mp-300", name: "HEAD Extreme MP 100 (300 g)", brand: "head", weight: 300, headSize: 100, colorFamily: "yellow", colorName: "Lime", colorHex: "#c6e03a", grips: { "2": 2 }, images: rk("head-extreme-mp", [1, 2, 3, 4, 5, 6]), match: ["extrememp"] },
  { slug: "yonex-ezone-105-275", name: "Yonex EZONE 105 (275 g)", brand: "yonex", weight: 275, headSize: 105, colorFamily: "blue", colorName: "Blast Blue", colorHex: "#2f63c8", grips: { "1": 2 }, images: rk("yonex-ezone-105", [1, 2, 3, 4]), match: ["ezone105"] },
  { slug: "yonex-vcore-300", name: "Yonex VCORE (300 g)", brand: "yonex", weight: 300, colorFamily: "red", colorName: "Red", colorHex: "#d8333a", grips: { "2": 1 }, images: rk("yonex-vcore", ALL5), match: ["vcore300", "vcore100"] },
];

/**
 * The store's racket prices (price list of 15 December 2026), in euro cents, VAT included.
 * "Pure Drive (LE)" without a weight is the 300 g Spectra LE; "Yonex V Core" and "Yonex Ezone" are the
 * only VCORE and EZONE in stock.
 */
export const racketPrices: Record<string, number> = {
  "babolat-pure-aero-305": 27000,
  "babolat-pure-aero-285": 25000,
  "babolat-pure-aero-270": 25000,
  "babolat-pure-drive-300": 22000,
  "babolat-pure-drive-285": 22000,
  "babolat-pure-drive-le-300": 27000,
  "babolat-pure-drive-le-285": 27000,
  "babolat-evo-drive-270": 15000,
  "babolat-evo-drive-lite-255": 13500,
  "wilson-ultra-100l-280": 20000,
  "wilson-blade-305": 27000,
  "wilson-redline-305": 27000,
  "wilson-redline-100-300": 25000,
  "head-extreme-mp-300": 18000,
  "yonex-vcore-300": 29000,
  "yonex-ezone-105-275": 24000,
};

const RACKET: L5 = { en: "Tennis racket", nl: "Tennisracket", de: "Tennisschläger", fr: "Raquette de tennis", ru: "Теннисная ракетка" };

/** "Tennis racket · 300 g · 100 in²". */
export function racketTagline(r: StoreRacket): LocalizedText {
  const out = {} as L5;
  for (const l of Object.keys(RACKET) as (keyof L5)[]) {
    out[l] = [RACKET[l], `${r.weight} ${l === "ru" ? "г" : "g"}`, r.headSize ? `${r.headSize} in²` : ""].filter(Boolean).join(" · ");
  }
  return out;
}

const EDITION: L5 = { en: "Limited edition", nl: "Gelimiteerde editie", de: "Limitierte Edition", fr: "Édition limitée", ru: "Лимитированная серия" };

/** Description from the facts we have: model, weight, head size where known, the edition. */
export function racketDescription(r: StoreRacket): LocalizedText {
  const h = r.headSize;
  const e = (l: keyof L5) => (r.edition ? ` ${EDITION[l]} (${r.edition}).` : "");
  return {
    en: `${r.name}: tennis racket, ${r.weight} g${h ? `, head size ${h} in²` : ""}.${e("en")} The grip sizes in stock are shown on this page. We string it with the string of your choice: pick one when you book a restring.`,
    nl: `${r.name}: tennisracket, ${r.weight} g${h ? `, kopgrootte ${h} in²` : ""}.${e("nl")} De gripmaten op voorraad staan op deze pagina. Wij bespannen hem met de snaar van je keuze: kies er een wanneer je een bespanning boekt.`,
    de: `${r.name}: Tennisschläger, ${r.weight} g${h ? `, Kopfgröße ${h} in²` : ""}.${e("de")} Die vorrätigen Griffstärken finden Sie auf dieser Seite. Wir bespannen ihn mit der Saite Ihrer Wahl: wählen Sie sie bei der Buchung einer Bespannung.`,
    fr: `${r.name} : raquette de tennis, ${r.weight} g${h ? `, tamis ${h} in²` : ""}.${e("fr")} Les tailles de manche en stock sont indiquées sur cette page. Nous la cordons avec le cordage de votre choix : choisissez-le en réservant un cordage.`,
    ru: `${r.name}: теннисная ракетка, ${r.weight} г${h ? `, размер головы ${h} in²` : ""}.${e("ru")} Размеры ручки в наличии указаны на этой странице. Натянем струну на ваш выбор: выберите её при заказе перетяжки.`,
  };
}

// ─── Shoes and accessories ──────────────────────────────────────────────────

/**
 * Shoes and accessories from the store's photos. Names, counts and the words quoted in the texts are
 * read off the packaging; the shoe's court type and the size in stock come from the store. No prices
 * were supplied: "price on request". Packs whose count is not printed in the photo say no count.
 */
export type StoreGear = {
  slug: string;
  name: string;
  brand: string;
  category: "shoes" | "accessories";
  specs: Record<string, SpecValue>;
  colorName: string | null;
  colorHex: string | null;
  /** Colour versions of one product share a group (swatches on the product page). */
  styleGroup?: string;
  /** Shoes: EU size → pairs in stock. Without it the product has one plain variant. */
  sizes?: Record<string, number>;
  tagline: LocalizedText;
  description: LocalizedText;
  images: string[];
  match: string[];
};

const acc = (slug: string) => [`/products/accessories/${slug}.webp`];
const primeTour = (color: "white" | "mint"): StoreGear => {
  const c = {
    white: { en: "white", nl: "wit", de: "Weiß", fr: "blanc", ru: "белый" },
    mint: { en: "mint", nl: "mint", de: "Mint", fr: "menthe", ru: "мятный" },
  }[color];
  return {
    slug: `head-prime-tour-60-${color}`,
    name: "HEAD Prime Tour × 60",
    brand: "head",
    category: "accessories",
    specs: { productType: "overgrip", feel: "tacky", pieces: "60", colorFamily: color === "white" ? "white" : "green" },
    colorName: color === "white" ? "White" : "Mint",
    colorHex: color === "white" ? "#f2f2ee" : "#7fd8c4",
    styleGroup: "head-prime-tour-60",
    tagline: { en: "Overgrips · jar of 60 · 0.60 mm", nl: "Overgrips · pot van 60 · 0,60 mm", de: "Overgrips · Dose mit 60 Stück · 0,60 mm", fr: "Surgrips · boîte de 60 · 0,60 mm", ru: "Овергрипы · банка 60 шт. · 0,60 мм" },
    description: {
      en: `HEAD Prime Tour overgrips, a jar of 60, colour ${c.en}. On the packaging: 0.60 mm thick, 5.0 g, “Tackiness” and “Comfort”.`,
      nl: `HEAD Prime Tour overgrips, een pot van 60 stuks, kleur ${c.nl}. Op de verpakking: 0,60 mm dik, 5,0 g, „Tackiness” en „Comfort”.`,
      de: `HEAD Prime Tour Overgrips, Dose mit 60 Stück, Farbe ${c.de}. Auf der Verpackung: 0,60 mm stark, 5,0 g, „Tackiness“ und „Comfort“.`,
      fr: `Surgrips HEAD Prime Tour, boîte de 60, coloris ${c.fr}. Sur l’emballage : 0,60 mm d’épaisseur, 5,0 g, « Tackiness » et « Comfort ».`,
      ru: `Овергрипы HEAD Prime Tour, банка на 60 штук, цвет ${c.ru}. На упаковке: толщина 0,60 мм, вес 5,0 г, «Tackiness» (липкость) и «Comfort» (комфорт).`,
    },
    images: acc(`head-prime-tour-60-${color}`),
    match: [`primetour60${color}`],
  };
};

export const storeGear: StoreGear[] = [
  {
    // The store: size EU 44 in stock, All Court. Photos: the store's four views of the black/white shoe.
    slug: "wilson-rush-pro-all-court",
    name: "Wilson Rush Pro All Court",
    brand: "wilson",
    category: "shoes",
    specs: { productType: "shoes", surface: "all-court", colorFamily: "black" },
    colorName: "Black / White",
    colorHex: "#1c201e",
    sizes: { "44": 1 },
    tagline: { en: "Tennis shoes · All court", nl: "Tennisschoenen · Alle ondergronden", de: "Tennisschuhe · Allcourt", fr: "Chaussures de tennis · Toutes surfaces", ru: "Теннисные кроссовки · для всех покрытий" },
    description: {
      en: "Wilson Rush Pro tennis shoes for all court surfaces, black with white. The EU sizes in stock are shown on this page.",
      nl: "Wilson Rush Pro tennisschoenen voor alle ondergronden, zwart met wit. De EU-maten op voorraad staan op deze pagina.",
      de: "Wilson Rush Pro Tennisschuhe für alle Beläge (Allcourt), Schwarz mit Weiß. Die vorrätigen EU-Größen finden Sie auf dieser Seite.",
      fr: "Chaussures de tennis Wilson Rush Pro toutes surfaces, noir et blanc. Les pointures EU en stock sont indiquées sur cette page.",
      ru: "Теннисные кроссовки Wilson Rush Pro для всех покрытий (All Court), чёрные с белым. Размеры в наличии (европейская сетка) указаны на этой странице.",
    },
    images: [1, 2, 3, 4].map((n) => `/products/shoes/wilson-rush-pro/${n}.webp`),
    match: ["rushpro"],
  },
  primeTour("white"),
  primeTour("mint"),
  {
    // The store: a replacement for the racket's base grip. Words quoted from the card; no count printed.
    slug: "wilson-feather-thin-black",
    name: "Wilson Feather Thin",
    brand: "wilson",
    category: "accessories",
    specs: { productType: "replacement-grip", colorFamily: "black" },
    colorName: "Black",
    colorHex: "#1f1f1f",
    tagline: { en: "Replacement grip · black", nl: "Basisgrip · zwart", de: "Basisband · Schwarz", fr: "Grip de base · noir", ru: "Базовая намотка · чёрная" },
    description: {
      en: "Wilson Feather Thin replacement grip, black. It replaces the base grip on the racket handle; an overgrip can go on top. On the packaging: “Feather Thin”, “Feel” and “Replacement grip”.",
      nl: "Wilson Feather Thin basisgrip, zwart. Vervangt de basisgrip op het handvat van het racket; daarover kan een overgrip. Op de verpakking: „Feather Thin”, „Feel” en „Replacement grip”.",
      de: "Wilson Feather Thin Basisband, Schwarz. Ersetzt das Basisband am Schlägergriff; darüber kann ein Overgrip gewickelt werden. Auf der Verpackung: „Feather Thin“, „Feel“ und „Replacement grip“.",
      fr: "Grip de base Wilson Feather Thin, noir. Il remplace le grip de base sur le manche de la raquette ; un surgrip peut se poser par-dessus. Sur l’emballage : « Feather Thin », « Feel » et « Replacement grip ».",
      ru: "Базовая намотка Wilson Feather Thin, чёрная. Ставится на ручку ракетки вместо старой базовой намотки, сверху можно намотать овергрип. На упаковке: «Feather Thin» (очень тонкая), «Feel» и «Replacement grip» (базовая намотка).",
    },
    images: acc("wilson-feather-thin-black"),
    match: ["featherthin"],
  },
  {
    slug: "wilson-pro-feel-dampener",
    name: "Wilson Pro Feel",
    brand: "wilson",
    category: "accessories",
    specs: { productType: "dampener", pieces: "2", colorFamily: "green" },
    colorName: "Green",
    colorHex: "#1d4a3a",
    tagline: { en: "Vibration dampener · pack of 2", nl: "Trillingsdemper · 2 stuks", de: "Vibrationsdämpfer · 2 Stück", fr: "Antivibrateur · lot de 2", ru: "Виброгаситель · 2 шт." },
    description: {
      en: "Wilson Pro Feel vibration dampeners, 2 in a pack, dark green with the Wilson W. On the packaging: “Shock absorption”.",
      nl: "Wilson Pro Feel trillingsdempers, 2 per verpakking, donkergroen met de Wilson-W. Op de verpakking: „Shock absorption”.",
      de: "Wilson Pro Feel Vibrationsdämpfer, 2 Stück pro Packung, Dunkelgrün mit dem Wilson-W. Auf der Verpackung: „Shock absorption“.",
      fr: "Antivibrateurs Wilson Pro Feel, 2 par paquet, vert foncé avec le W de Wilson. Sur l’emballage : « Shock absorption ».",
      ru: "Виброгасители Wilson Pro Feel, 2 штуки в упаковке, тёмно-зелёные с буквой W. На упаковке: «Shock absorption» (гасит вибрацию).",
    },
    images: acc("wilson-pro-feel"),
    match: ["profeel"],
  },
  {
    slug: "wilson-roland-garros-dampeners-50",
    name: "Wilson Roland-Garros Dampeners × 50",
    brand: "wilson",
    category: "accessories",
    specs: { productType: "dampener", pieces: "50" },
    colorName: null,
    colorHex: null,
    tagline: { en: "Vibration dampeners · box of 50", nl: "Trillingsdempers · doos van 50", de: "Vibrationsdämpfer · Box mit 50 Stück", fr: "Antivibrateurs · boîte de 50", ru: "Виброгасители · коробка 50 шт." },
    description: {
      en: "Wilson dampeners with Roland-Garros designs, a box of 50: assorted colours and prints (ball, tournament logo, W, Eiffel Tower). The box says Wilson is an official partner of Roland-Garros.",
      nl: "Wilson-dempers met Roland-Garros-ontwerpen, doos van 50: verschillende kleuren en prints (bal, toernooilogo, W, Eiffeltoren). Op de doos: Wilson is officiële partner van Roland-Garros.",
      de: "Wilson-Dämpfer mit Roland-Garros-Motiven, Box mit 50 Stück: verschiedene Farben und Motive (Ball, Turnierlogo, W, Eiffelturm). Laut Box ist Wilson offizieller Partner von Roland-Garros.",
      fr: "Antivibrateurs Wilson aux couleurs de Roland-Garros, boîte de 50 : couleurs et motifs assortis (balle, logo du tournoi, W, tour Eiffel). La boîte indique que Wilson est partenaire officiel de Roland-Garros.",
      ru: "Виброгасители Wilson с символикой Roland-Garros, коробка на 50 штук: разные цвета и рисунки (мяч, логотип турнира, буква W, Эйфелева башня). На коробке: Wilson — официальный партнёр Roland-Garros.",
    },
    images: acc("wilson-roland-garros-50"),
    match: ["rolandgarros"],
  },
  {
    slug: "head-pro-damp-jar",
    name: "HEAD Pro Damp Jar",
    brand: "head",
    category: "accessories",
    specs: { productType: "dampener" },
    colorName: null,
    colorHex: null,
    tagline: { en: "Vibration dampeners · jar, assorted colours", nl: "Trillingsdempers · pot, diverse kleuren", de: "Vibrationsdämpfer · Dose, gemischte Farben", fr: "Antivibrateurs · boîte, couleurs assorties", ru: "Виброгасители · банка, разные цвета" },
    description: {
      en: "HEAD Pro Damp vibration dampeners in a jar, assorted colours with the HEAD logo. On the packaging: “Shock absorption” and “Comfort”.",
      nl: "HEAD Pro Damp trillingsdempers in een pot, diverse kleuren met het HEAD-logo. Op de verpakking: „Shock absorption” en „Comfort”.",
      de: "HEAD Pro Damp Vibrationsdämpfer in der Dose, gemischte Farben mit HEAD-Logo. Auf der Verpackung: „Shock absorption“ und „Comfort“.",
      fr: "Antivibrateurs HEAD Pro Damp en boîte, couleurs assorties avec le logo HEAD. Sur l’emballage : « Shock absorption » et « Comfort ».",
      ru: "Виброгасители HEAD Pro Damp в банке, разные цвета с логотипом HEAD. На упаковке: «Shock absorption» (гасит вибрацию) и «Comfort».",
    },
    images: acc("head-pro-damp-jar"),
    match: ["prodampjar"],
  },
  {
    slug: "babolat-custom-damp-box",
    name: "Babolat Custom Damp",
    brand: "babolat",
    category: "accessories",
    specs: { productType: "dampener" },
    colorName: null,
    colorHex: null,
    tagline: { en: "Vibration dampeners · box, assorted colours", nl: "Trillingsdempers · doos, diverse kleuren", de: "Vibrationsdämpfer · Box, gemischte Farben", fr: "Antivibrateurs · boîte, couleurs assorties", ru: "Виброгасители · коробка, разные цвета" },
    description: {
      en: "Babolat Custom Damp vibration dampeners in a box, assorted colours and designs with the Babolat logo. On the box: “Feel” and “Vibration absorption”.",
      nl: "Babolat Custom Damp trillingsdempers in een doos, diverse kleuren en ontwerpen met het Babolat-logo. Op de doos: „Feel” en „Vibration absorption”.",
      de: "Babolat Custom Damp Vibrationsdämpfer in der Box, gemischte Farben und Motive mit Babolat-Logo. Auf der Box: „Feel“ und „Vibration absorption“.",
      fr: "Antivibrateurs Babolat Custom Damp en boîte, couleurs et motifs assortis avec le logo Babolat. Sur la boîte : « Feel » et « Vibration absorption ».",
      ru: "Виброгасители Babolat Custom Damp в коробке, разные цвета и рисунки с логотипом Babolat. На коробке: «Feel» и «Vibration absorption» (гасит вибрацию).",
    },
    images: acc("babolat-custom-damp"),
    match: ["customdamp"],
  },
];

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
  /** Null for a product without options (one plain variant). */
  optionKey: string | null;
  variants: { sku: string; value: string | null; stock: number }[];
  images: string[];
  match: string[];
  ean?: string;
  /** Price in euro cents, VAT included. Without it the product is "price on request" (0). */
  price?: number;
  /**
   * What an earlier deployment seeded, where the store has since sent more (photos, label details).
   * A product that still shows exactly the old photos gets the new set, and the same for its specs,
   * tagline and description; rows elsewhere that still show an old photo get the new one in its place.
   * Anything changed in the admin is left alone.
   */
  previous?: {
    images: string[];
    specs: Record<string, SpecValue>;
    tagline: LocalizedText;
    description: LocalizedText;
    /** Name and colour as seeded before; changed only while the product still has them. */
    name?: string;
    colorName?: string | null;
    colorHex?: string | null;
  };
  /** Order in listings: strings first, then rackets, then shoes and accessories. */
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
      price: r.price ?? racketPrices[r.slug],
      previous: old && {
        images: old.images,
        specs: racketSpecs(old),
        tagline: racketTagline(old),
        description: racketDescription(old),
        name: old.name,
        colorName: old.colorName ?? null,
        colorHex: old.colorHex ?? null,
      },
      position: 300 + i,
    };
  });
  const gear: StoreItem[] = storeGear.map((g, i) => {
    const sku = g.slug.toUpperCase();
    return {
      slug: g.slug,
      sku,
      name: g.name,
      brand: g.brand,
      category: g.category,
      specs: g.specs,
      colorName: g.colorName,
      colorHex: g.colorHex,
      styleGroup: g.styleGroup ?? null,
      tagline: g.tagline,
      description: g.description,
      optionKey: g.sizes ? "size" : null,
      variants: g.sizes
        ? Object.entries(g.sizes)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([size, stock]) => ({ sku: `${sku}-${size}`, value: size, stock }))
        : [{ sku, value: null, stock: 0 }],
      images: g.images,
      match: g.match,
      position: 400 + i,
    };
  });
  return [...strings, ...rackets, ...gear];
}
