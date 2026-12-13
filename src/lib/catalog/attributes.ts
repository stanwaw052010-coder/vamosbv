/**
 * Attribute registry — single source of truth for product specifications,
 * filters, spec tables and the comparison page. Labels are localized.
 */
import type { Locale, LocalizedText } from "@/lib/i18n/config";

export type AttributeType = "enum" | "range" | "text";

export type AttributeDef = {
  key: string;
  label: LocalizedText;
  type: AttributeType;
  unit?: string;
  /** Localized labels for enum values. Unlisted values are shown as-is. */
  values?: Record<string, LocalizedText>;
  /** Order of enum values in filters. */
  order?: string[];
};

const L = (en: string, nl: string, de: string, fr: string, ru: string): LocalizedText => ({ en, nl, de, fr, ru });

export const attributes: Record<string, AttributeDef> = {
  headSize: { key: "headSize", type: "enum", unit: "in²", label: L("Head size", "Kopgrootte", "Kopfgröße", "Tamis", "Размер головы") },
  weight: { key: "weight", type: "range", unit: "g", label: L("Weight", "Gewicht", "Gewicht", "Poids", "Вес") },
  balance: { key: "balance", type: "text", unit: "mm", label: L("Balance point", "Balanspunt", "Balancepunkt", "Point d’équilibre", "Точка баланса") },
  balanceType: {
    key: "balanceType",
    type: "enum",
    label: L("Balance", "Balans", "Balance", "Équilibre", "Баланс"),
    order: ["headlight", "even", "headheavy"],
    values: {
      headlight: L("Head-light", "Koplicht", "Grifflastig", "Léger en tête", "Лёгкая голова"),
      even: L("Even", "Neutraal", "Ausgewogen", "Neutre", "Нейтральный"),
      headheavy: L("Head-heavy", "Kopzwaar", "Kopflastig", "Lourd en tête", "Тяжёлая голова"),
    },
  },
  stringPattern: { key: "stringPattern", type: "enum", label: L("String pattern", "Besnaringspatroon", "Saitenbild", "Plan de cordage", "Схема струн") },
  length: { key: "length", type: "text", unit: "mm", label: L("Length", "Lengte", "Länge", "Longueur", "Длина") },
  stiffness: { key: "stiffness", type: "text", unit: "RA", label: L("Stiffness", "Stijfheid", "Steifigkeit", "Rigidité", "Жёсткость") },
  beam: { key: "beam", type: "text", unit: "mm", label: L("Beam width", "Profielbreedte", "Rahmenprofil", "Épaisseur du cadre", "Профиль обода") },
  level: {
    key: "level",
    type: "enum",
    label: L("Player level", "Spelniveau", "Spielniveau", "Niveau de jeu", "Уровень игрока"),
    order: ["beginner", "intermediate", "advanced", "pro"],
    values: {
      beginner: L("Beginner", "Beginner", "Einsteiger", "Débutant", "Начинающий"),
      intermediate: L("Intermediate", "Gevorderd", "Fortgeschritten", "Intermédiaire", "Любитель"),
      advanced: L("Advanced", "Ervaren", "Ambitioniert", "Confirmé", "Продвинутый"),
      pro: L("Tour / competition", "Competitie", "Turnier", "Compétition", "Профессионал"),
    },
  },
  surface: {
    key: "surface",
    type: "enum",
    label: L("Court surface", "Ondergrond", "Belag", "Surface", "Покрытие"),
    order: ["clay", "all-court", "hard", "grass"],
    values: {
      clay: L("Clay", "Gravel", "Sand", "Terre battue", "Грунт"),
      "all-court": L("All court", "Alle ondergronden", "Allcourt", "Toutes surfaces", "Универсальное"),
      hard: L("Hard court", "Hardcourt", "Hartplatz", "Dur", "Хард"),
      grass: L("Grass", "Gras", "Rasen", "Gazon", "Трава"),
    },
  },
  gender: {
    key: "gender",
    type: "enum",
    label: L("Fit for", "Voor", "Für", "Pour", "Для кого"),
    order: ["men", "women", "unisex", "kids"],
    values: {
      men: L("Men", "Heren", "Herren", "Homme", "Мужчины"),
      women: L("Women", "Dames", "Damen", "Femme", "Женщины"),
      unisex: L("Unisex", "Unisex", "Unisex", "Unisexe", "Унисекс"),
      kids: L("Kids", "Kinderen", "Kinder", "Enfant", "Дети"),
    },
  },
  colorFamily: {
    key: "colorFamily",
    type: "enum",
    label: L("Colour", "Kleur", "Farbe", "Couleur", "Цвет"),
    order: ["white", "green", "blue", "yellow", "orange", "red", "pink", "sand", "grey", "black"],
    values: {
      white: L("White", "Wit", "Weiß", "Blanc", "Белый"),
      green: L("Green", "Groen", "Grün", "Vert", "Зелёный"),
      blue: L("Blue", "Blauw", "Blau", "Bleu", "Синий"),
      yellow: L("Yellow", "Geel", "Gelb", "Jaune", "Жёлтый"),
      red: L("Red / clay", "Rood / gravel", "Rot / Sand", "Rouge / brique", "Красный"),
      pink: L("Pink", "Roze", "Pink", "Rose", "Розовый"),
      sand: L("Sand", "Zand", "Sand", "Sable", "Песочный"),
      grey: L("Grey", "Grijs", "Grau", "Gris", "Серый"),
      orange: L("Orange", "Oranje", "Orange", "Orange", "Оранжевый"),
      black: L("Black", "Zwart", "Schwarz", "Noir", "Чёрный"),
    },
  },
  shoeWeight: { key: "shoeWeight", type: "text", unit: "g", label: L("Weight (EU 42)", "Gewicht (EU 42)", "Gewicht (EU 42)", "Poids (EU 42)", "Вес (EU 42)") },
  drop: { key: "drop", type: "text", unit: "mm", label: L("Heel-to-toe drop", "Drop", "Sprengung", "Drop", "Перепад") },
  ballType: {
    key: "ballType",
    type: "enum",
    label: L("Ball type", "Type bal", "Balltyp", "Type de balle", "Тип мяча"),
    values: {
      pressurized: L("Pressurised", "Met druk", "Druckball", "Pressurisée", "Напорный"),
      pressureless: L("Pressureless", "Drukloos", "Drucklos", "Sans pression", "Безнапорный"),
      stage2: L("Stage 2 (orange)", "Stage 2 (oranje)", "Stage 2 (orange)", "Stage 2 (orange)", "Stage 2 (оранжевый)"),
    },
  },
  ballsPerTube: { key: "ballsPerTube", type: "text", label: L("Balls per tube", "Ballen per koker", "Bälle pro Dose", "Balles par tube", "Мячей в тубе") },
  apparelType: {
    key: "apparelType",
    type: "enum",
    label: L("Garment", "Kledingstuk", "Kleidungsstück", "Vêtement", "Изделие"),
    values: {
      polo: L("Polo", "Polo", "Polo", "Polo", "Поло"),
      tee: L("T-shirt", "T-shirt", "T-Shirt", "T-shirt", "Футболка"),
      shorts: L("Shorts", "Short", "Shorts", "Short", "Шорты"),
      skirt: L("Skirt", "Rok", "Rock", "Jupe", "Юбка"),
      dress: L("Dress", "Jurk", "Kleid", "Robe", "Платье"),
      midlayer: L("Mid-layer", "Midlayer", "Midlayer", "Sous-couche", "Утепляющий слой"),
    },
  },
  fabric: {
    key: "fabric",
    type: "text",
    label: L("Fabric", "Stof", "Material", "Matière", "Материал"),
    values: {
      "poly-elastane": L("92% recycled polyester, 8% elastane", "92% gerecycleerd polyester, 8% elastaan", "92% recyceltes Polyester, 8% Elasthan", "92% polyester recyclé, 8% élasthanne", "92% переработанный полиэстер, 8% эластан"),
      "poly-mesh": L("100% recycled polyester mesh", "100% gerecycleerd polyester mesh", "100% recyceltes Polyester-Mesh", "Mesh 100% polyester recyclé", "Сетка из 100% переработанного полиэстера"),
      "stretch-woven": L("88% polyester, 12% elastane stretch woven", "88% polyester, 12% elastaan stretchweefsel", "88% Polyester, 12% Elasthan, Stretchgewebe", "Tissé stretch 88% polyester, 12% élasthanne", "Эластичная ткань: 88% полиэстер, 12% эластан"),
      "brushed-poly": L("Brushed-back recycled polyester", "Geborsteld gerecycleerd polyester", "Innen angerautes recyceltes Polyester", "Polyester recyclé brossé", "Переработанный полиэстер с начёсом"),
      "skirt-shorts": L("Recycled polyester with built-in shorts", "Gerecycleerd polyester met binnenshort", "Recyceltes Polyester mit Innenhose", "Polyester recyclé avec short intégré", "Переработанный полиэстер, встроенные шорты"),
      "jersey-shorts": L("Recycled polyester jersey with built-in shorts", "Gerecycleerde polyester jersey met binnenshort", "Recycelter Polyester-Jersey mit Innenhose", "Jersey polyester recyclé avec short intégré", "Трикотаж из переработанного полиэстера, встроенные шорты"),
    },
  },
  fit: {
    key: "fit",
    type: "text",
    label: L("Fit", "Pasvorm", "Passform", "Coupe", "Посадка"),
    values: {
      regular: L("Regular", "Normaal", "Normal", "Classique", "Стандартная"),
      athletic: L("Athletic", "Atletisch", "Athletisch", "Athlétique", "Атлетическая"),
      fitted: L("Fitted", "Aansluitend", "Tailliert", "Ajustée", "Приталенная"),
    },
  },
  bagType: {
    key: "bagType",
    type: "enum",
    label: L("Bag type", "Type tas", "Taschentyp", "Type de sac", "Тип сумки"),
    values: {
      "racket-bag": L("Racket bag", "Rackettas", "Schlägertasche", "Thermobag", "Чехол-сумка"),
      backpack: L("Backpack", "Rugzak", "Rucksack", "Sac à dos", "Рюкзак"),
    },
  },
  capacity: { key: "capacity", type: "enum", unit: "", label: L("Racket capacity", "Aantal rackets", "Schlägerfächer", "Nombre de raquettes", "Вместимость (ракеток)") },
  volume: { key: "volume", type: "text", unit: "L", label: L("Volume", "Volume", "Volumen", "Volume", "Объём") },
  productType: {
    key: "productType",
    type: "enum",
    label: L("Product type", "Producttype", "Produkttyp", "Type de produit", "Тип товара"),
    values: {
      string: L("String", "Snaar", "Saite", "Cordage", "Струна"),
      overgrip: L("Overgrip", "Overgrip", "Overgrip", "Surgrip", "Овергрип"),
      "replacement-grip": L("Replacement grip", "Basisgrip", "Basisband", "Grip de base", "Базовая намотка"),
      racket: L("Racket", "Racket", "Schläger", "Raquette", "Ракетка"),
      balls: L("Balls", "Ballen", "Bälle", "Balles", "Мячи"),
      shoes: L("Shoes", "Schoenen", "Schuhe", "Chaussures", "Обувь"),
      bag: L("Bag", "Tas", "Tasche", "Sac", "Сумка"),
      cap: L("Cap", "Pet", "Kappe", "Casquette", "Кепка"),
      wristband: L("Wristband", "Polsband", "Schweißband", "Poignet", "Напульсник"),
      headband: L("Headband", "Hoofdband", "Stirnband", "Bandeau", "Повязка"),
      dampener: L("Dampener", "Demper", "Vibrationsdämpfer", "Antivibrateur", "Виброгаситель"),
      socks: L("Socks", "Sokken", "Socken", "Chaussettes", "Носки"),
    },
  },
  material: {
    key: "material",
    type: "enum",
    label: L("Material", "Materiaal", "Material", "Matériau", "Материал"),
    values: {
      polyester: L("Polyester (mono)", "Polyester (mono)", "Polyester (Mono)", "Polyester (mono)", "Полиэстер (моно)"),
      multifilament: L("Multifilament", "Multifilament", "Multifilament", "Multifilament", "Мультифиламент"),
      "shaped-poly": L("Shaped polyester", "Gevormde polyester", "Profilierte Polyester", "Polyester profilé", "Профилированный полиэстер"),
      "synthetic-gut": L("Synthetic gut", "Synthetische darm", "Synthetik", "Boyau synthétique", "Синтетика"),
      "natural-gut": L("Natural gut", "Natuurdarm", "Naturdarm", "Boyau naturel", "Натуральная кишка"),
      hybrid: L("Hybrid set", "Hybride set", "Hybrid-Set", "Set hybride", "Гибридный комплект"),
    },
  },
  // String profile, rated 1–5 by the store. Used by the string finder and shown as bars on string pages.
  power: { key: "power", type: "text", unit: "/ 5", label: L("Power", "Power", "Power", "Puissance", "Мощность") },
  control: { key: "control", type: "text", unit: "/ 5", label: L("Control", "Controle", "Kontrolle", "Contrôle", "Контроль") },
  spin: { key: "spin", type: "text", unit: "/ 5", label: L("Spin", "Spin", "Spin", "Effet", "Вращение") },
  comfort: { key: "comfort", type: "text", unit: "/ 5", label: L("Comfort", "Comfort", "Komfort", "Confort", "Комфорт") },
  durability: { key: "durability", type: "text", unit: "/ 5", label: L("Durability", "Duurzaamheid", "Haltbarkeit", "Durabilité", "Долговечность") },
  gauge: { key: "gauge", type: "enum", unit: "mm", label: L("Gauge", "Dikte", "Stärke", "Jauge", "Калибр") },
  feel: {
    key: "feel",
    type: "enum",
    label: L("Feel", "Gevoel", "Gefühl", "Toucher", "Ощущение"),
    values: {
      tacky: L("Tacky", "Kleverig", "Haftend", "Collant", "Липкий"),
      dry: L("Dry", "Droog", "Trocken", "Sec", "Сухой"),
      cushioned: L("Cushioned", "Gedempt", "Gedämpft", "Amorti", "Амортизирующий"),
    },
  },
  juniorLength: { key: "juniorLength", type: "enum", unit: "″", label: L("Length", "Lengte", "Länge", "Longueur", "Длина") },
  age: { key: "age", type: "text", label: L("Recommended age", "Aanbevolen leeftijd", "Empfohlenes Alter", "Âge conseillé", "Рекомендуемый возраст") },
  pairs: { key: "pairs", type: "text", label: L("Pairs", "Paar", "Paar", "Paires", "Пар") },
  pieces: { key: "pieces", type: "text", label: L("Pieces", "Stuks", "Stück", "Pièces", "Штук") },
};

/** Variant option axes (one axis per product). */
export const optionLabels: Record<string, LocalizedText> = {
  grip: L("Grip size", "Gripmaat", "Griffstärke", "Taille de manche", "Размер ручки"),
  size: L("Size", "Maat", "Größe", "Taille", "Размер"),
  pack: L("Pack", "Verpakking", "Packung", "Conditionnement", "Упаковка"),
  length: L("Length", "Lengte", "Länge", "Longueur", "Длина"),
};

/** Human label for a variant option value (e.g. grip "2" → "L2"). */
export function formatOptionValue(optionKey: string | null, value: string | null, locale: Locale): string {
  if (!value) return "";
  if (optionKey === "grip") return `L${value}`;
  if (optionKey === "pack") {
    const [n, unit] = value.split(":");
    const units: Record<string, LocalizedText> = {
      tube: L("tube", "koker", "Dose", "tube", "туба"),
      tubes: L("tubes", "kokers", "Dosen", "tubes", "туб"),
      pack: L("pack", "pak", "Pack", "lot", "упаковка"),
      grips: L("grips", "grips", "Griffbänder", "grips", "намоток"),
    };
    const u = units[unit ?? "pack"];
    return `${n} × ${u ? (u[locale] ?? u.en) : unit}`;
  }
  if (optionKey === "length") {
    const map: Record<string, LocalizedText> = {
      set: L("Set · 12 m", "Set · 12 m", "Set · 12 m", "Garniture · 12 m", "Набор · 12 м"),
      reel: L("Reel · 200 m", "Rol · 200 m", "Rolle · 200 m", "Bobine · 200 m", "Бобина · 200 м"),
    };
    return map[value]?.[locale] ?? map[value]?.en ?? value;
  }
  return value;
}

export function attrLabel(key: string, locale: Locale) {
  const a = attributes[key];
  return a ? (a.label[locale] ?? a.label.en) : key;
}

export function formatAttrValue(key: string, value: unknown, locale: Locale): string {
  const def = attributes[key];
  const one = (v: unknown) => {
    const s = String(v);
    const mapped = def?.values?.[s];
    if (mapped) return mapped[locale] ?? mapped.en;
    if (def?.unit) return def.unit === "″" ? `${s}″` : `${s} ${def.unit}`.trim();
    return s;
  };
  if (Array.isArray(value)) return value.map(one).join(", ");
  return one(value);
}

/** Display order of specs on product pages (keys not present on a product are skipped). */
export const specOrder = [
  "productType",
  "headSize",
  "weight",
  "balance",
  "balanceType",
  "length",
  "stringPattern",
  "stiffness",
  "beam",
  "juniorLength",
  "age",
  "surface",
  "shoeWeight",
  "drop",
  "apparelType",
  "fabric",
  "fit",
  "bagType",
  "capacity",
  "volume",
  "material",
  "gauge",
  "power",
  "control",
  "spin",
  "comfort",
  "durability",
  "feel",
  "ballType",
  "ballsPerTube",
  "pieces",
  "pairs",
  "gender",
  "level",
];

/** Spec keys shown as the "key numbers" strip on rackets. */
export const keySpecs = ["headSize", "weight", "balance", "stringPattern", "juniorLength", "gauge", "capacity"];
