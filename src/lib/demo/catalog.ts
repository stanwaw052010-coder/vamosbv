/**
 * DEMO CATALOG — clearly fictional brands, prices and stock.
 * ─────────────────────────────────────────────────────────
 * The brief does not yet list the store's brands, assortment or prices (sections 01–02 were
 * not provided). This dataset exists only to demonstrate the store and is flagged `isDemo`
 * in the database. Replace it via Admin → Products, or run `npm run db:reset -- --empty`.
 */
import type { LocalizedText } from "@/lib/i18n/config";
import type { RenderSpec } from "@/lib/renders/types";
import type { Archetype, CopyTemplate } from "./copy";

const L = (en: string, nl: string, de: string, fr: string, ru: string): LocalizedText => ({ en, nl, de, fr, ru });

export type DemoCategory = {
  slug: string;
  parent?: string;
  name: LocalizedText;
  description?: LocalizedText;
  filters: string[];
  art?: RenderSpec;
};

export const demoCategories: DemoCategory[] = [
  {
    slug: "rackets",
    name: L("Rackets", "Rackets", "Schläger", "Raquettes", "Ракетки"),
    description: L(
      "Frames for every game — from first lessons to tournament play.",
      "Frames voor elk spel — van de eerste les tot toernooispel.",
      "Rahmen für jedes Spiel — von der ersten Stunde bis zum Turnier.",
      "Des cadres pour tous les jeux — de la première leçon à la compétition.",
      "Ракетки для любой игры — от первых уроков до турниров.",
    ),
    filters: ["headSize", "weight", "balanceType", "stringPattern", "grip", "level"],
    art: { kind: "racket", primary: "#1a3125", secondary: "#f1eee4", accent: "#c2d14b", mark: "Vamos", variant: "16x19", backdrop: "#e4e8dc" },
  },
  { slug: "control", parent: "rackets", name: L("Tour & control", "Tour & controle", "Tour & Kontrolle", "Tour & contrôle", "Контроль"), filters: [] },
  { slug: "power-spin", parent: "rackets", name: L("Power & spin", "Power & spin", "Power & Spin", "Puissance & effet", "Мощь и вращение"), filters: [] },
  { slug: "comfort", parent: "rackets", name: L("Comfort & light", "Comfort & licht", "Komfort & leicht", "Confort & légèreté", "Комфорт и лёгкость"), filters: [] },
  {
    slug: "balls",
    name: L("Balls", "Ballen", "Bälle", "Balles", "Мячи"),
    description: L(
      "Match and training balls by the tube or by the carton.",
      "Wedstrijd- en trainingsballen per koker of per doos.",
      "Match- und Trainingsbälle in der Dose oder im Karton.",
      "Balles de match et d’entraînement, au tube ou au carton.",
      "Матчевые и тренировочные мячи — тубами и коробками.",
    ),
    filters: ["ballType", "surface", "pack"],
    art: { kind: "ball-tube", primary: "#1a3125", secondary: "#c2d14b", accent: "#c2d14b", mark: "Vamos", backdrop: "#ece9dc" },
  },
  { slug: "match-balls", parent: "balls", name: L("Match balls", "Wedstrijdballen", "Matchbälle", "Balles de match", "Матчевые"), filters: [] },
  { slug: "training-balls", parent: "balls", name: L("Training balls", "Trainingsballen", "Trainingsbälle", "Balles d’entraînement", "Тренировочные"), filters: [] },
  {
    slug: "shoes",
    name: L("Shoes", "Schoenen", "Schuhe", "Chaussures", "Обувь"),
    description: L(
      "Court-specific footwear for clay, hard and all-court play.",
      "Schoenen per ondergrond: gravel, hardcourt en all-court.",
      "Schuhe für Sand, Hartplatz und Allcourt.",
      "Chaussures par surface : terre battue, dur et toutes surfaces.",
      "Обувь под покрытие: грунт, хард и универсальная.",
    ),
    filters: ["size", "surface", "gender", "colorFamily"],
    art: { kind: "shoe", primary: "#f4f1ea", secondary: "#e8e2d4", accent: "#35664c", mark: "Vamos", variant: "clay", backdrop: "#e8e4d8" },
  },
  { slug: "mens-shoes", parent: "shoes", name: L("Men", "Heren", "Herren", "Homme", "Мужская"), filters: [] },
  { slug: "womens-shoes", parent: "shoes", name: L("Women", "Dames", "Damen", "Femme", "Женская"), filters: [] },
  {
    slug: "apparel",
    name: L("Apparel", "Kleding", "Bekleidung", "Vêtements", "Одежда"),
    description: L(
      "Technical clothing that breathes, dries fast and moves with you.",
      "Technische kleding die ademt, snel droogt en meebeweegt.",
      "Technische Kleidung, die atmet, schnell trocknet und mitgeht.",
      "Des vêtements techniques respirants, à séchage rapide.",
      "Техничная одежда: дышит, быстро сохнет и не стесняет движений.",
    ),
    filters: ["size", "apparelType", "gender", "colorFamily"],
    art: { kind: "polo", primary: "#f6f3ec", secondary: "#1a3125", accent: "#c2d14b", mark: "Vamos", backdrop: "#e6e9df" },
  },
  { slug: "mens-apparel", parent: "apparel", name: L("Men", "Heren", "Herren", "Homme", "Мужская"), filters: [] },
  { slug: "womens-apparel", parent: "apparel", name: L("Women", "Dames", "Damen", "Femme", "Женская"), filters: [] },
  {
    slug: "bags",
    name: L("Bags", "Tassen", "Taschen", "Sacs", "Сумки"),
    description: L(
      "Racket bags and backpacks with thermal protection.",
      "Rackettassen en rugzakken met thermische bescherming.",
      "Schlägertaschen und Rucksäcke mit Thermoschutz.",
      "Thermobags et sacs à dos avec protection isotherme.",
      "Сумки и рюкзаки с термозащитой.",
    ),
    filters: ["bagType", "capacity", "colorFamily"],
    art: { kind: "bag", primary: "#1a3125", secondary: "#e9e4d8", accent: "#c2d14b", mark: "Vamos", variant: "12", backdrop: "#e8e5d9" },
  },
  { slug: "racket-bags", parent: "bags", name: L("Racket bags", "Rackettassen", "Schlägertaschen", "Thermobags", "Чехлы-сумки"), filters: [] },
  { slug: "backpacks", parent: "bags", name: L("Backpacks", "Rugzakken", "Rucksäcke", "Sacs à dos", "Рюкзаки"), filters: [] },
  {
    slug: "strings-grips",
    name: L("Strings & grips", "Snaren & grips", "Saiten & Griffbänder", "Cordages & grips", "Струны и намотки"),
    description: L(
      "Strings, overgrips and base grips — tuned to how you play.",
      "Snaren, overgrips en basisgrips — afgestemd op jouw spel.",
      "Saiten, Overgrips und Basisbänder — passend zu Ihrem Spiel.",
      "Cordages, surgrips et grips de base — adaptés à votre jeu.",
      "Струны, овергрипы и базовые намотки — под ваш стиль.",
    ),
    filters: ["productType", "material", "gauge", "feel"],
    art: { kind: "string-reel", primary: "#1a3125", secondary: "#c2d14b", accent: "#c2d14b", mark: "Vamos", variant: "1.25", backdrop: "#e6e8db" },
  },
  { slug: "strings", parent: "strings-grips", name: L("Strings", "Snaren", "Saiten", "Cordages", "Струны"), filters: [] },
  { slug: "overgrips", parent: "strings-grips", name: L("Overgrips", "Overgrips", "Overgrips", "Surgrips", "Овергрипы"), filters: [] },
  { slug: "replacement-grips", parent: "strings-grips", name: L("Base grips", "Basisgrips", "Basisbänder", "Grips de base", "Базовые намотки"), filters: [] },
  {
    slug: "accessories",
    name: L("Accessories", "Accessoires", "Zubehör", "Accessoires", "Аксессуары"),
    description: L(
      "Caps, bands, dampeners and socks — the details that matter.",
      "Petten, banden, dempers en sokken — de details die tellen.",
      "Kappen, Bänder, Dämpfer und Socken — Details, die zählen.",
      "Casquettes, bandeaux, antivibrateurs et chaussettes.",
      "Кепки, напульсники, виброгасители и носки.",
    ),
    filters: ["productType", "colorFamily"],
    art: { kind: "cap", primary: "#f6f3ec", secondary: "#1a3125", accent: "#c2d14b", mark: "Vamos", backdrop: "#ebe8dc" },
  },
  {
    slug: "padel",
    name: L("Padel", "Padel", "Padel", "Padel", "Падел"),
    description: L(
      "Padel rackets, balls and bags for the fastest-growing game in Belgium.",
      "Padelrackets, ballen en tassen voor de snelst groeiende sport.",
      "Padelschläger, Bälle und Taschen.",
      "Raquettes, balles et sacs de padel.",
      "Ракетки, мячи и сумки для падела.",
    ),
    filters: ["shape", "weight", "level", "productType"],
    art: { kind: "padel", primary: "#e9e4d8", secondary: "#1a3125", accent: "#c2d14b", mark: "Vamos", variant: "diamond", backdrop: "#e4e8dc" },
  },
  { slug: "padel-rackets", parent: "padel", name: L("Padel rackets", "Padelrackets", "Padelschläger", "Raquettes de padel", "Ракетки для падела"), filters: [] },
  { slug: "padel-gear", parent: "padel", name: L("Balls & bags", "Ballen & tassen", "Bälle & Taschen", "Balles & sacs", "Мячи и сумки"), filters: [] },
  {
    slug: "junior",
    name: L("Junior", "Junior", "Junior", "Junior", "Детям"),
    description: L(
      "Rackets, stage balls and shoes sized for young players.",
      "Rackets, stageballen en schoenen op maat van jonge spelers.",
      "Schläger, Stage-Bälle und Schuhe für junge Spieler.",
      "Raquettes, balles stage et chaussures pour jeunes joueurs.",
      "Ракетки, мячи stage и обувь для юных игроков.",
    ),
    filters: ["productType", "juniorLength"],
    art: { kind: "junior-racket", primary: "#bf4f2a", secondary: "#f1eee4", accent: "#c2d14b", mark: "Vamos", variant: "16x18", backdrop: "#efe3d6" },
  },
];

export type DemoBrand = { slug: string; name: string };
export const demoBrands: DemoBrand[] = [
  { slug: "aurelle", name: "Aurelle" },
  { slug: "kinetik", name: "Kinetik" },
  { slug: "meridian", name: "Meridian" },
  { slug: "northcourt", name: "Northcourt" },
  { slug: "strata", name: "Strata" },
  { slug: "halden", name: "Halden" },
  { slug: "pivot", name: "Pivot" },
  { slug: "orbita", name: "Orbita" },
];

export type DemoVariant = { value: string | null; stock: number; price?: number };
export type DemoProduct = {
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  compareAt?: number;
  specs: Record<string, string | number | string[]>;
  optionKey?: "grip" | "size" | "pack" | "length";
  variants: DemoVariant[];
  color?: { name: string; hex: string };
  styleGroup?: string;
  featured?: boolean;
  isNew?: boolean;
  render: RenderSpec;
  archetype: Archetype;
  copy: CopyTemplate;
};

// deterministic pseudo-random stock so the demo shows in-stock, low-stock and sold-out states
let seed = 7;
function rnd() {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
}
function stockFor(values: string[], soldOut: string[] = []): DemoVariant[] {
  return values.map((v) => ({
    value: v,
    stock: soldOut.includes(v) ? 0 : Math.round(rnd() * 11) + (rnd() > 0.8 ? 0 : 1),
  }));
}
const grips = (soldOut: string[] = []) => stockFor(["1", "2", "3", "4"], soldOut);
const menSizes = (soldOut: string[] = []) => stockFor(["40", "41", "42", "43", "44", "45", "46"], soldOut);
const womenSizes = (soldOut: string[] = []) => stockFor(["36", "37", "38", "39", "40", "41", "42"], soldOut);
const apparelSizes = (soldOut: string[] = []) => stockFor(["XS", "S", "M", "L", "XL", "XXL"], soldOut);
const single = (stock: number): DemoVariant[] => [{ value: null, stock }];

const G = "#1a3125"; // brand green
const BALL = "#c2d14b";
const CREAM = "#f1eee4";

function racketSpecs(headSize: number, weight: number, balance: number, pattern: string, ra: number, beam: string, level: string[]) {
  const balanceType = balance < 335 ? "headlight" : balance <= 350 ? "even" : "headheavy";
  return { productType: "racket", headSize, weight, balance, balanceType, stringPattern: pattern, length: 685, stiffness: ra, beam, level, colorFamily: "green" };
}

export const demoProducts: DemoProduct[] = [
  // ─── Rackets ───────────────────────────────────────────────────────────
  {
    slug: "aurelle-precision-98", sku: "AUR-PR98", name: "Aurelle Précision 98", brand: "aurelle", category: "control",
    price: 23995, specs: { ...racketSpecs(98, 305, 315, "18x20", 64, "21.5", ["advanced", "pro"]) },
    optionKey: "grip", variants: grips(["4"]), featured: true, isNew: true, color: { name: "Forest / Ball", hex: G },
    render: { kind: "racket", primary: G, secondary: CREAM, accent: BALL, mark: "Aurelle", variant: "18x20", backdrop: "#e4e8dc" },
    archetype: "control", copy: "racket",
  },
  {
    slug: "aurelle-precision-100", sku: "AUR-PR100", name: "Aurelle Précision 100", brand: "aurelle", category: "control",
    price: 22995, compareAt: 25995, specs: { ...racketSpecs(100, 300, 320, "16x19", 66, "23", ["intermediate", "advanced"]), colorFamily: "blue" },
    optionKey: "grip", variants: grips(), color: { name: "Navy / Chalk", hex: "#203a5e" },
    render: { kind: "racket", primary: "#203a5e", secondary: CREAM, accent: "#e9e4d8", mark: "Aurelle", variant: "16x19", backdrop: "#e3e6e4" },
    archetype: "control", copy: "racket",
  },
  {
    slug: "kinetik-velocity-100", sku: "KIN-VE100", name: "Kinetik Velocity 100", brand: "kinetik", category: "power-spin",
    price: 21995, specs: { ...racketSpecs(100, 300, 320, "16x19", 69, "23-26-23", ["intermediate", "advanced"]), colorFamily: "yellow" },
    optionKey: "grip", variants: grips(), featured: true, color: { name: "Ball / Forest", hex: BALL },
    render: { kind: "racket", primary: "#b9c84a", secondary: "#f4f1ea", accent: G, mark: "Kinetik", variant: "16x19", backdrop: "#eceadb" },
    archetype: "power", copy: "racket",
  },
  {
    slug: "kinetik-velocity-98-tour", sku: "KIN-VE98T", name: "Kinetik Velocity 98 Tour", brand: "kinetik", category: "control",
    price: 24995, specs: { ...racketSpecs(98, 315, 310, "18x20", 63, "21", ["advanced", "pro"]), colorFamily: "white" },
    optionKey: "grip", variants: grips(["1"]), isNew: true, color: { name: "Chalk / Forest", hex: "#ece8dd" },
    render: { kind: "racket", primary: "#e9e5da", secondary: "#f6f3ec", accent: G, mark: "Kinetik", variant: "18x20", backdrop: "#e1e6dd" },
    archetype: "tour", copy: "racket",
  },
  {
    slug: "kinetik-spin-lab-100", sku: "KIN-SL100", name: "Kinetik Spin Lab 100", brand: "kinetik", category: "power-spin",
    price: 20995, compareAt: 23995, specs: { ...racketSpecs(100, 295, 325, "16x18", 68, "24", ["intermediate"]), colorFamily: "red" },
    optionKey: "grip", variants: grips(), color: { name: "Clay / Chalk", hex: "#bf4f2a" },
    render: { kind: "racket", primary: "#bf4f2a", secondary: CREAM, accent: "#f1eee4", mark: "Kinetik", variant: "16x18", backdrop: "#efe5d9" },
    archetype: "spin", copy: "racket",
  },
  {
    slug: "aurelle-lumiere-105", sku: "AUR-LU105", name: "Aurelle Lumière 105", brand: "aurelle", category: "comfort",
    price: 15995, specs: { ...racketSpecs(105, 270, 345, "16x19", 62, "25", ["beginner", "intermediate"]), colorFamily: "blue" },
    optionKey: "grip", variants: grips(), color: { name: "Sky / Chalk", hex: "#7fa9c4" },
    render: { kind: "racket", primary: "#6f9ab6", secondary: CREAM, accent: "#f6f3ec", mark: "Aurelle", variant: "16x19", backdrop: "#e3e8e6" },
    archetype: "light", copy: "racket",
  },
  {
    slug: "kinetik-control-97", sku: "KIN-CT97", name: "Kinetik Control 97", brand: "kinetik", category: "control",
    price: 25995, specs: { ...racketSpecs(97, 320, 305, "16x19", 62, "20", ["pro"]) },
    optionKey: "grip", variants: grips(["1", "4"]), color: { name: "Deep forest", hex: "#213d2e" },
    render: { kind: "racket", primary: "#213d2e", secondary: CREAM, accent: "#bf4f2a", mark: "Kinetik", variant: "16x19", backdrop: "#e6e5da" },
    archetype: "tour", copy: "racket",
  },
  {
    slug: "aurelle-comfort-102", sku: "AUR-CF102", name: "Aurelle Comfort 102", brand: "aurelle", category: "comfort",
    price: 17995, compareAt: 19995, specs: { ...racketSpecs(102, 285, 335, "16x19", 60, "24", ["beginner", "intermediate"]), colorFamily: "white" },
    optionKey: "grip", variants: grips(), color: { name: "Chalk / Sage", hex: "#e9e4d8" },
    render: { kind: "racket", primary: "#e4dfd2", secondary: "#f6f3ec", accent: "#7fa48f", mark: "Aurelle", variant: "16x19", backdrop: "#e2e8e1" },
    archetype: "comfort", copy: "racket",
  },

  // ─── Balls ─────────────────────────────────────────────────────────────
  {
    slug: "orbita-championship", sku: "ORB-CH4", name: "Orbita Championship", brand: "orbita", category: "match-balls",
    price: 795, specs: { productType: "balls", ballType: "pressurized", surface: ["all-court"], ballsPerTube: 4 },
    optionKey: "pack", variants: [{ value: "1:tube", stock: 140, price: 795 }, { value: "6:tubes", stock: 40, price: 4495 }, { value: "18:tubes", stock: 12, price: 12995 }],
    featured: true, render: { kind: "ball-tube", primary: G, secondary: BALL, accent: BALL, mark: "Orbita", backdrop: "#ece9dc" },
    archetype: "ballMatch", copy: "balls",
  },
  {
    slug: "orbita-tour-pro", sku: "ORB-TP4", name: "Orbita Tour Pro", brand: "orbita", category: "match-balls",
    price: 895, specs: { productType: "balls", ballType: "pressurized", surface: ["hard", "grass"], ballsPerTube: 4 },
    optionKey: "pack", variants: [{ value: "1:tube", stock: 90, price: 895 }, { value: "6:tubes", stock: 18, price: 4995 }, { value: "18:tubes", stock: 0, price: 14495 }],
    isNew: true, render: { kind: "ball-tube", primary: "#e9e4d8", secondary: G, accent: "#bf4f2a", mark: "Orbita", backdrop: "#e5e8df" },
    archetype: "ballMatch", copy: "balls",
  },
  {
    slug: "orbita-clay-court", sku: "ORB-CC4", name: "Orbita Clay Court", brand: "orbita", category: "match-balls",
    price: 845, compareAt: 945, specs: { productType: "balls", ballType: "pressurized", surface: ["clay"], ballsPerTube: 4 },
    optionKey: "pack", variants: [{ value: "1:tube", stock: 75, price: 845 }, { value: "6:tubes", stock: 22, price: 4695 }, { value: "18:tubes", stock: 6, price: 13495 }],
    render: { kind: "ball-tube", primary: "#bf4f2a", secondary: "#f1eee4", accent: "#f1eee4", mark: "Orbita", backdrop: "#efe5d9" },
    archetype: "ballClay", copy: "balls",
  },
  {
    slug: "orbita-training-72", sku: "ORB-TR72", name: "Orbita Training 72", brand: "orbita", category: "training-balls",
    price: 11995, specs: { productType: "balls", ballType: "pressureless", surface: ["all-court"], pieces: 72 },
    variants: single(9), render: { kind: "ball-bucket", primary: "#e9e4d8", secondary: G, accent: "#bf4f2a", mark: "Orbita", backdrop: "#e6e8dc" },
    archetype: "ballTraining", copy: "balls",
  },

  // ─── Shoes ─────────────────────────────────────────────────────────────
  {
    slug: "kinetik-glide-pro-clay", sku: "KIN-GPC", name: "Kinetik Glide Pro Clay", brand: "kinetik", category: "mens-shoes",
    price: 14995, specs: { productType: "shoes", surface: ["clay"], gender: "men", shoeWeight: 385, drop: 9, colorFamily: "white" },
    optionKey: "size", variants: menSizes(["46"]), featured: true, isNew: true, color: { name: "Chalk / Forest", hex: "#f4f1ea" }, styleGroup: "glide-pro",
    render: { kind: "shoe", primary: "#f4f1ea", secondary: "#e8e2d4", accent: "#35664c", mark: "Kinetik", variant: "clay", backdrop: "#e8e4d8" },
    archetype: "shoeClay", copy: "shoes",
  },
  {
    slug: "kinetik-glide-pro-all-court", sku: "KIN-GPA", name: "Kinetik Glide Pro All Court", brand: "kinetik", category: "mens-shoes",
    price: 14995, specs: { productType: "shoes", surface: ["all-court", "hard"], gender: "men", shoeWeight: 395, drop: 9, colorFamily: "green" },
    optionKey: "size", variants: menSizes(), color: { name: "Forest / Ball", hex: G }, styleGroup: "glide-pro",
    render: { kind: "shoe", primary: "#24432f", secondary: "#f1eee4", accent: BALL, mark: "Kinetik", variant: "allcourt", backdrop: "#e4e8dc" },
    archetype: "shoeAllCourt", copy: "shoes",
  },
  {
    slug: "meridian-baseline-ac", sku: "MER-BLA", name: "Meridian Baseline AC", brand: "meridian", category: "mens-shoes",
    price: 11995, compareAt: 13995, specs: { productType: "shoes", surface: ["all-court"], gender: "men", shoeWeight: 370, drop: 8, colorFamily: "blue" },
    optionKey: "size", variants: menSizes(["40", "41"]), color: { name: "Navy / Ball", hex: "#203a5e" },
    render: { kind: "shoe", primary: "#203a5e", secondary: "#ece8dd", accent: BALL, mark: "Meridian", variant: "allcourt", backdrop: "#e3e6e4" },
    archetype: "shoeAllCourt", copy: "shoes",
  },
  {
    slug: "meridian-baseline-clay-w", sku: "MER-BLCW", name: "Meridian Baseline Clay W", brand: "meridian", category: "womens-shoes",
    price: 11995, specs: { productType: "shoes", surface: ["clay"], gender: "women", shoeWeight: 320, drop: 8, colorFamily: "sand" },
    optionKey: "size", variants: womenSizes(), color: { name: "Sand / Clay", hex: "#e9dfca" },
    render: { kind: "shoe", primary: "#e9dfca", secondary: "#f6f3ec", accent: "#bf4f2a", mark: "Meridian", variant: "clay", backdrop: "#efe7da" },
    archetype: "shoeClay", copy: "shoes",
  },
  {
    slug: "meridian-sprint-lite-w", sku: "MER-SLW", name: "Meridian Sprint Lite W", brand: "meridian", category: "womens-shoes",
    price: 10995, specs: { productType: "shoes", surface: ["all-court", "hard"], gender: "women", shoeWeight: 295, drop: 10, colorFamily: "blue" },
    optionKey: "size", variants: womenSizes(["36"]), isNew: true, color: { name: "Sky / Forest", hex: "#9cc3da" },
    render: { kind: "shoe", primary: "#9cc0d6", secondary: "#f6f3ec", accent: G, mark: "Meridian", variant: "allcourt", backdrop: "#e3e8e6" },
    archetype: "shoeLight", copy: "shoes",
  },
  {
    slug: "kinetik-glide-pro-w", sku: "KIN-GPW", name: "Kinetik Glide Pro W", brand: "kinetik", category: "womens-shoes",
    price: 14495, specs: { productType: "shoes", surface: ["all-court"], gender: "women", shoeWeight: 330, drop: 9, colorFamily: "white" },
    optionKey: "size", variants: womenSizes(), color: { name: "Chalk / Ball", hex: "#f4f1ea" },
    render: { kind: "shoe", primary: "#f4f1ea", secondary: "#e9e4d8", accent: "#a9b93b", mark: "Kinetik", variant: "allcourt", backdrop: "#e9eadf" },
    archetype: "shoeAllCourt", copy: "shoes",
  },

  // ─── Apparel ───────────────────────────────────────────────────────────
  {
    slug: "northcourt-performance-polo", sku: "NOR-PP-CH", name: "Northcourt Performance Polo", brand: "northcourt", category: "mens-apparel",
    price: 5995, specs: { apparelType: "polo", gender: "men", fabric: "poly-elastane", fit: "regular", colorFamily: "white" },
    optionKey: "size", variants: apparelSizes(["XS"]), featured: true, color: { name: "Chalk", hex: "#f6f3ec" }, styleGroup: "nc-polo",
    render: { kind: "polo", primary: "#f6f3ec", secondary: G, accent: BALL, mark: "Northcourt", backdrop: "#e6e9df" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-performance-polo-forest", sku: "NOR-PP-FO", name: "Northcourt Performance Polo", brand: "northcourt", category: "mens-apparel",
    price: 5995, specs: { apparelType: "polo", gender: "men", fabric: "poly-elastane", fit: "regular", colorFamily: "green" },
    optionKey: "size", variants: apparelSizes(), color: { name: "Forest", hex: "#24432f" }, styleGroup: "nc-polo",
    render: { kind: "polo", primary: "#24432f", secondary: "#f1eee4", accent: BALL, mark: "Northcourt", backdrop: "#e4e8dc" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-match-tee", sku: "NOR-MT-NV", name: "Northcourt Match Tee", brand: "northcourt", category: "mens-apparel",
    price: 3995, compareAt: 4995, specs: { apparelType: "tee", gender: "men", fabric: "poly-mesh", fit: "athletic", colorFamily: "blue" },
    optionKey: "size", variants: apparelSizes(), color: { name: "Navy", hex: "#203a5e" },
    render: { kind: "tee", primary: "#2b4d7a", secondary: "#f4f1ea", accent: BALL, mark: "Northcourt", backdrop: "#e3e6e4" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-tour-shorts", sku: "NOR-TS-FO", name: "Northcourt Tour Shorts 7″", brand: "northcourt", category: "mens-apparel",
    price: 4995, specs: { apparelType: "shorts", gender: "men", fabric: "stretch-woven", fit: "regular", colorFamily: "green" },
    optionKey: "size", variants: apparelSizes(["XXL"]), color: { name: "Forest", hex: "#24432f" },
    render: { kind: "shorts", primary: "#24432f", secondary: "#f4f1ea", accent: BALL, mark: "Northcourt", backdrop: "#e4e8dc" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-thermal-half-zip", sku: "NOR-HZ-FO", name: "Northcourt Thermal Half-Zip", brand: "northcourt", category: "mens-apparel",
    price: 8995, specs: { apparelType: "midlayer", gender: "unisex", fabric: "brushed-poly", fit: "regular", colorFamily: "green" },
    optionKey: "size", variants: apparelSizes(), isNew: true, color: { name: "Deep forest", hex: "#1a3125" },
    render: { kind: "halfzip", primary: "#1f3a2b", secondary: "#f4f1ea", accent: BALL, mark: "Northcourt", backdrop: "#e6e5da" },
    archetype: "layer", copy: "apparel",
  },
  {
    slug: "northcourt-pleated-skirt", sku: "NOR-SK-CH", name: "Northcourt Pleated Skirt", brand: "northcourt", category: "womens-apparel",
    price: 5495, specs: { apparelType: "skirt", gender: "women", fabric: "skirt-shorts", fit: "regular", colorFamily: "white" },
    optionKey: "size", variants: stockFor(["XS", "S", "M", "L", "XL"]), color: { name: "Chalk", hex: "#f6f3ec" },
    render: { kind: "skirt", primary: "#f6f3ec", secondary: G, accent: "#35664c", mark: "Northcourt", backdrop: "#e6e9df" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-court-dress", sku: "NOR-DR-SG", name: "Northcourt Court Dress", brand: "northcourt", category: "womens-apparel",
    price: 8495, specs: { apparelType: "dress", gender: "women", fabric: "jersey-shorts", fit: "fitted", colorFamily: "green" },
    optionKey: "size", variants: stockFor(["XS", "S", "M", "L", "XL"], ["XL"]), featured: true, isNew: true, color: { name: "Sage", hex: "#9bc2b0" },
    render: { kind: "dress", primary: "#a3c4b2", secondary: "#f4f1ea", accent: G, mark: "Northcourt", backdrop: "#e7ebe1" },
    archetype: "apparel", copy: "apparel",
  },
  {
    slug: "northcourt-match-tee-w", sku: "NOR-MTW-CL", name: "Northcourt Match Tee W", brand: "northcourt", category: "womens-apparel",
    price: 3995, specs: { apparelType: "tee", gender: "women", fabric: "poly-mesh", fit: "fitted", colorFamily: "red" },
    optionKey: "size", variants: stockFor(["XS", "S", "M", "L", "XL"]), color: { name: "Clay", hex: "#bf4f2a" },
    render: { kind: "tee", primary: "#c25a35", secondary: "#f4f1ea", accent: "#f1eee4", mark: "Northcourt", backdrop: "#efe5d9" },
    archetype: "apparel", copy: "apparel",
  },

  // ─── Bags ──────────────────────────────────────────────────────────────
  {
    slug: "halden-tour-12r", sku: "HAL-T12", name: "Halden Tour 12R", brand: "halden", category: "racket-bags",
    price: 12995, specs: { productType: "bag", bagType: "racket-bag", capacity: 12, volume: 75, colorFamily: "green" },
    variants: single(14), featured: true, color: { name: "Forest / Ball", hex: G },
    render: { kind: "bag", primary: G, secondary: "#e9e4d8", accent: BALL, mark: "Halden", variant: "12", backdrop: "#e8e5d9" },
    archetype: "bagTour", copy: "bags",
  },
  {
    slug: "halden-tour-9r", sku: "HAL-T9", name: "Halden Tour 9R", brand: "halden", category: "racket-bags",
    price: 10995, specs: { productType: "bag", bagType: "racket-bag", capacity: 9, volume: 58, colorFamily: "blue" },
    variants: single(3), color: { name: "Navy / Chalk", hex: "#203a5e" },
    render: { kind: "bag", primary: "#203a5e", secondary: "#e9e4d8", accent: BALL, mark: "Halden", variant: "9", backdrop: "#e3e6e4" },
    archetype: "bagTour", copy: "bags",
  },
  {
    slug: "halden-club-6r", sku: "HAL-C6", name: "Halden Club 6R", brand: "halden", category: "racket-bags",
    price: 8995, compareAt: 9995, specs: { productType: "bag", bagType: "racket-bag", capacity: 6, volume: 42, colorFamily: "white" },
    variants: single(11), color: { name: "Chalk / Clay", hex: "#e9e4d8" },
    render: { kind: "bag", primary: "#e9e4d8", secondary: "#bf4f2a", accent: "#bf4f2a", mark: "Halden", variant: "6", backdrop: "#efe7da" },
    archetype: "bagTour", copy: "bags",
  },
  {
    slug: "halden-pro-backpack", sku: "HAL-BP", name: "Halden Pro Backpack", brand: "halden", category: "backpacks",
    price: 7995, specs: { productType: "bag", bagType: "backpack", capacity: 2, volume: 32, colorFamily: "sand" },
    variants: single(0), isNew: true, color: { name: "Sand / Forest", hex: "#e9e4d8" },
    render: { kind: "backpack", primary: "#e5dfd0", secondary: G, accent: "#bf4f2a", mark: "Halden", backdrop: "#e6e8dc" },
    archetype: "backpack", copy: "bags",
  },

  // ─── Strings & grips ───────────────────────────────────────────────────
  {
    slug: "strata-poly-tour-125", sku: "STR-PT125", name: "Strata Poly Tour 1.25", brand: "strata", category: "strings",
    price: 1795, specs: { productType: "string", material: "polyester", gauge: "1.25", colorFamily: "yellow" },
    optionKey: "length", variants: [{ value: "set", stock: 60, price: 1795 }, { value: "reel", stock: 7, price: 16995 }], featured: true,
    render: { kind: "string-reel", primary: G, secondary: BALL, accent: BALL, mark: "Strata", variant: "1.25", backdrop: "#e6e8db" },
    archetype: "stringPoly", copy: "strings",
  },
  {
    slug: "strata-multi-soft-130", sku: "STR-MS130", name: "Strata Multi Soft 1.30", brand: "strata", category: "strings",
    price: 1995, specs: { productType: "string", material: "multifilament", gauge: "1.30", colorFamily: "white" },
    optionKey: "length", variants: [{ value: "set", stock: 38, price: 1995 }, { value: "reel", stock: 2, price: 18995 }],
    render: { kind: "string-set", primary: "#e9e4d8", secondary: "#bf4f2a", accent: G, mark: "Strata", variant: "1.30", backdrop: "#ece8dc" },
    archetype: "stringMulti", copy: "strings",
  },
  {
    slug: "strata-hex-spin-125", sku: "STR-HX125", name: "Strata Hex Spin 1.25", brand: "strata", category: "strings",
    price: 1895, specs: { productType: "string", material: "shaped-poly", gauge: "1.25", colorFamily: "red" },
    optionKey: "length", variants: [{ value: "set", stock: 44, price: 1895 }, { value: "reel", stock: 0, price: 17995 }], isNew: true,
    render: { kind: "string-reel", primary: "#e9e4d8", secondary: "#bf4f2a", accent: G, mark: "Strata", variant: "1.25", backdrop: "#efe5d9" },
    archetype: "spin", copy: "strings",
  },
  {
    slug: "strata-tack-overgrip", sku: "STR-TOG", name: "Strata Tack Overgrip", brand: "strata", category: "overgrips",
    price: 995, specs: { productType: "overgrip", feel: "tacky", colorFamily: "white" },
    optionKey: "pack", variants: [{ value: "3:grips", stock: 80, price: 995 }, { value: "12:grips", stock: 25, price: 3495 }],
    render: { kind: "overgrip", primary: "#f6f3ec", secondary: G, accent: BALL, mark: "Strata", variant: "3", backdrop: "#e6e9df" },
    archetype: "gripTacky", copy: "grips",
  },
  {
    slug: "strata-dry-overgrip", sku: "STR-DOG", name: "Strata Dry Overgrip", brand: "strata", category: "overgrips",
    price: 1095, compareAt: 1295, specs: { productType: "overgrip", feel: "dry", colorFamily: "blue" },
    optionKey: "pack", variants: [{ value: "3:grips", stock: 50, price: 1095 }, { value: "30:grips", stock: 6, price: 6995 }],
    render: { kind: "overgrip", primary: "#8fb5cc", secondary: "#f4f1ea", accent: G, mark: "Strata", variant: "3", backdrop: "#e3e8e6" },
    archetype: "gripDry", copy: "grips",
  },
  {
    slug: "strata-cushion-grip", sku: "STR-CG", name: "Strata Cushion Grip", brand: "strata", category: "replacement-grips",
    price: 1495, specs: { productType: "replacement-grip", feel: "cushioned", colorFamily: "blue" },
    variants: single(26), render: { kind: "replacement-grip", primary: "#2f4f78", secondary: "#f4f1ea", accent: BALL, mark: "Strata", backdrop: "#e3e6e4" },
    archetype: "gripCushion", copy: "grips",
  },

  // ─── Accessories ───────────────────────────────────────────────────────
  {
    slug: "northcourt-classic-cap", sku: "NOR-CAP", name: "Northcourt Classic Cap", brand: "northcourt", category: "accessories",
    price: 2995, specs: { productType: "cap", colorFamily: "white" }, variants: single(31), color: { name: "Chalk", hex: "#f6f3ec" },
    render: { kind: "cap", primary: "#f6f3ec", secondary: G, accent: BALL, mark: "Northcourt", backdrop: "#ebe8dc" },
    archetype: "cap", copy: "accessories",
  },
  {
    slug: "northcourt-wristband-duo", sku: "NOR-WB2", name: "Northcourt Wristband Duo", brand: "northcourt", category: "accessories",
    price: 1495, specs: { productType: "wristband", colorFamily: "green", pieces: 2 }, variants: single(45), color: { name: "Forest", hex: G },
    render: { kind: "wristband", primary: "#24432f", secondary: "#f4f1ea", accent: BALL, mark: "NC", backdrop: "#e4e8dc" },
    archetype: "band", copy: "accessories",
  },
  {
    slug: "northcourt-headband", sku: "NOR-HB", name: "Northcourt Headband", brand: "northcourt", category: "accessories",
    price: 1295, specs: { productType: "headband", colorFamily: "white" }, variants: single(18), color: { name: "Chalk", hex: "#f6f3ec" },
    render: { kind: "headband", primary: "#f6f3ec", secondary: G, accent: "#35664c", mark: "NC", backdrop: "#e6e9df" },
    archetype: "band", copy: "accessories",
  },
  {
    slug: "strata-shock-dampener", sku: "STR-DMP", name: "Strata Shock Dampener (2-pack)", brand: "strata", category: "accessories",
    price: 795, specs: { productType: "dampener", colorFamily: "yellow", pieces: 2 }, variants: single(64),
    render: { kind: "dampener", primary: BALL, secondary: "#bf4f2a", accent: G, mark: "Strata", backdrop: "#eceadb" },
    archetype: "dampener", copy: "accessories",
  },
  {
    slug: "meridian-performance-socks", sku: "MER-SCK3", name: "Meridian Performance Socks (3 pairs)", brand: "meridian", category: "accessories",
    price: 1995, specs: { productType: "socks", colorFamily: "white", pairs: 3 },
    optionKey: "size", variants: stockFor(["35–38", "39–42", "43–46"]),
    render: { kind: "socks", primary: "#f6f3ec", secondary: G, accent: "#35664c", mark: "Meridian", backdrop: "#e6e9df" },
    archetype: "socks", copy: "accessories",
  },

  // ─── Padel ─────────────────────────────────────────────────────────────
  {
    slug: "pivot-carbon-diamond", sku: "PIV-CD", name: "Pivot Carbon Diamond", brand: "pivot", category: "padel-rackets",
    price: 22995, specs: { productType: "racket", shape: "diamond", weight: 370, core: "EVA hard", face: "Carbon fibre", level: ["advanced", "pro"] },
    variants: single(8), featured: true, isNew: true,
    render: { kind: "padel", primary: "#e9e4d8", secondary: G, accent: BALL, mark: "Pivot", variant: "diamond", backdrop: "#e4e8dc" },
    archetype: "padelPower", copy: "padel",
  },
  {
    slug: "pivot-control-round", sku: "PIV-CR", name: "Pivot Control Round", brand: "pivot", category: "padel-rackets",
    price: 13995, compareAt: 15995, specs: { productType: "racket", shape: "round", weight: 355, core: "EVA soft", face: "Fibreglass", level: ["beginner", "intermediate"] },
    variants: single(15), render: { kind: "padel", primary: "#24432f", secondary: "#e9e4d8", accent: "#bf4f2a", mark: "Pivot", variant: "round", backdrop: "#e6e5da" },
    archetype: "padelControl", copy: "padel",
  },
  {
    slug: "pivot-hybrid-teardrop", sku: "PIV-HT", name: "Pivot Hybrid Teardrop", brand: "pivot", category: "padel-rackets",
    price: 17995, specs: { productType: "racket", shape: "teardrop", weight: 365, core: "EVA medium", face: "Carbon / fibreglass", level: ["intermediate", "advanced"] },
    variants: single(2), render: { kind: "padel", primary: "#203a5e", secondary: "#e9e4d8", accent: BALL, mark: "Pivot", variant: "teardrop", backdrop: "#e3e6e4" },
    archetype: "padelHybrid", copy: "padel",
  },
  {
    slug: "orbita-padel-pro", sku: "ORB-PP3", name: "Orbita Padel Pro", brand: "orbita", category: "padel-gear",
    price: 595, specs: { productType: "balls", ballType: "pressurized", ballsPerTube: 3 },
    optionKey: "pack", variants: [{ value: "1:tube", stock: 120, price: 595 }, { value: "24:tubes", stock: 9, price: 12995 }],
    render: { kind: "padel-balls", primary: "#e9e4d8", secondary: G, accent: "#bf4f2a", mark: "Orbita", backdrop: "#e6e8dc" },
    archetype: "padelBalls", copy: "padelGear",
  },
  {
    slug: "pivot-padel-tour-bag", sku: "PIV-BAG", name: "Pivot Padel Tour Bag", brand: "pivot", category: "padel-gear",
    price: 8995, specs: { productType: "bag", capacity: 4, volume: 45 },
    variants: single(6), render: { kind: "bag", primary: "#24432f", secondary: "#e9e4d8", accent: "#bf4f2a", mark: "Pivot", variant: "4", backdrop: "#e4e8dc" },
    archetype: "padelBag", copy: "padelGear",
  },

  // ─── Junior ────────────────────────────────────────────────────────────
  {
    slug: "aurelle-junior-25", sku: "AUR-JR25", name: "Aurelle Junior 25", brand: "aurelle", category: "junior",
    price: 6995, specs: { productType: "racket", juniorLength: 25, age: "9–10", weight: 240, headSize: 100 },
    variants: single(17), featured: true,
    render: { kind: "junior-racket", primary: "#bf4f2a", secondary: CREAM, accent: BALL, mark: "Aurelle", variant: "16x18", backdrop: "#efe3d6" },
    archetype: "junior", copy: "junior",
  },
  {
    slug: "aurelle-junior-23", sku: "AUR-JR23", name: "Aurelle Junior 23", brand: "aurelle", category: "junior",
    price: 5995, specs: { productType: "racket", juniorLength: 23, age: "7–8", weight: 215, headSize: 97 },
    variants: single(12), render: { kind: "junior-racket", primary: "#6f9ab6", secondary: CREAM, accent: BALL, mark: "Aurelle", variant: "16x17", backdrop: "#e3e8e6" },
    archetype: "junior", copy: "junior",
  },
  {
    slug: "kinetik-junior-26", sku: "KIN-JR26", name: "Kinetik Junior 26", brand: "kinetik", category: "junior",
    price: 7995, compareAt: 8995, specs: { productType: "racket", juniorLength: 26, age: "10–12", weight: 250, headSize: 100 },
    variants: single(9), render: { kind: "junior-racket", primary: "#b9c84a", secondary: "#f4f1ea", accent: G, mark: "Kinetik", variant: "16x19", backdrop: "#eceadb" },
    archetype: "junior", copy: "junior",
  },
  {
    slug: "orbita-stage-2", sku: "ORB-ST2", name: "Orbita Stage 2", brand: "orbita", category: "junior",
    price: 695, specs: { productType: "balls", ballType: "stage2", ballsPerTube: 4 },
    optionKey: "pack", variants: [{ value: "1:tube", stock: 70, price: 695 }, { value: "6:tubes", stock: 14, price: 3795 }],
    render: { kind: "ball-tube", primary: "#f2e6d2", secondary: "#e07a2e", accent: "#e07a2e", mark: "Orbita", variant: "stage2", backdrop: "#efe5d9" },
    archetype: "ballJunior", copy: "balls",
  },
  {
    slug: "kinetik-junior-court", sku: "KIN-JRC", name: "Kinetik Junior Court", brand: "kinetik", category: "junior",
    price: 5995, specs: { productType: "shoes", surface: ["all-court"], gender: "kids", shoeWeight: 260, drop: 8, colorFamily: "white" },
    optionKey: "size", variants: stockFor(["31", "32", "33", "34", "35", "36", "37"]),
    render: { kind: "shoe", primary: "#f4f1ea", secondary: "#e9e4d8", accent: "#bf4f2a", mark: "Kinetik", variant: "allcourt", backdrop: "#efe7da" },
    archetype: "shoeJunior", copy: "shoes",
  },
];

export function demoRender(slug: string): RenderSpec | undefined {
  return demoProducts.find((p) => p.slug === slug)?.render;
}
export function demoCategoryArt(slug: string): RenderSpec | undefined {
  return demoCategories.find((c) => c.slug === slug)?.art;
}
