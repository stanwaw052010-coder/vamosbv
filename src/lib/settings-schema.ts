/**
 * Store settings — types and defaults. Stored in the `settings` table and editable in Admin → Settings.
 *
 * IMPORTANT: shipping prices, the free-shipping threshold and all store details below are
 * PLACEHOLDERS. The brief says "yes" to automatic shipping cost and to free shipping from a
 * certain amount, but the amount ("???") and the rates were not provided.
 */
import type { LocalizedText } from "@/lib/i18n/config";

export type StoreInfo = {
  legalName: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
  openingHours: string;
  instagramHandle: string;
  facebookUrl: string;
  /** Short statement shown on the About page; replace with the client's own story. */
  about: LocalizedText | null;
};

export type Carrier = "bpost" | "dhl" | "other";
export type ShippingMethod = {
  id: string;
  carrier: Carrier;
  type: "home" | "pickup" | "express";
  label: LocalizedText;
  eta: LocalizedText;
  /** Price per zone in cents; null = not available in that zone. */
  rates: Record<string, number | null>;
  /** Whether the free-shipping threshold applies to this method. */
  freeEligible: boolean;
  enabled: boolean;
};
export type ShippingZone = { id: string; name: string; countries: string[] };
export type ShippingConfig = {
  /** In cents; null disables free shipping. */
  freeShippingThreshold: number | null;
  zones: ShippingZone[];
  methods: ShippingMethod[];
  /** Becomes true once the client confirms real rates in the admin. */
  confirmed: boolean;
};

export type Policies = {
  returns: LocalizedText | null;
  privacy: LocalizedText | null;
  terms: LocalizedText | null;
};

/**
 * Racket stringing service. All prices are PLACEHOLDERS until the store confirms them
 * (`confirmed`); the storefront says so while `confirmed` is false.
 */
export type StringingConfig = {
  enabled: boolean;
  confirmed: boolean;
  /** Labour per racket in cents when the string comes from the shop. */
  labour: number;
  /** Labour per racket when the customer brings their own string. */
  ownStringLabour: number;
  /** Shown as the standard turnaround; empty = no promise is shown. */
  turnaround: LocalizedText | null;
  express: { enabled: boolean; price: number; turnaround: LocalizedText | null };
  overgrip: { enabled: boolean; price: number };
  stencil: { enabled: boolean; price: number };
  dropOff: { inStore: boolean; byPost: boolean };
  /** Return of the strung racket by post (Belgium), price per booking in cents. */
  returnByPost: { enabled: boolean; price: number };
  /** Shown on the booking page and in the confirmation email, e.g. where to leave rackets. */
  instructions: LocalizedText | null;
};

/** Seasonal look of the storefront. "auto" = New Year look from 1 December to 10 January (Brussels time). */
export type FestiveConfig = { newYear: "auto" | "on" | "off" };

export type Settings = { store: StoreInfo; shipping: ShippingConfig; policies: Policies; stringing: StringingConfig; festive: FestiveConfig };

/** The store's public email address (given by the store). Shown on the site and used as the reply address of emails. */
export const STORE_EMAIL = "vamos.bv@gmail.com";

const L = (en: string, nl: string, de: string, fr: string, ru: string): LocalizedText => ({ en, nl, de, fr, ru });

export const defaultSettings: Settings = {
  store: {
    legalName: "",
    email: STORE_EMAIL,
    phone: "",
    address: "",
    vatNumber: "",
    openingHours: "",
    instagramHandle: "",
    facebookUrl: "",
    about: null,
  },
  shipping: {
    freeShippingThreshold: 10000,
    confirmed: false,
    zones: [
      { id: "be", name: "Belgium", countries: ["BE"] },
      { id: "benelux", name: "Netherlands & Luxembourg", countries: ["NL", "LU"] },
      { id: "eu1", name: "EU zone 1", countries: ["FR", "DE", "AT", "IT", "ES", "PT", "IE", "DK"] },
      {
        id: "eu2",
        name: "EU zone 2",
        countries: ["SE", "FI", "PL", "CZ", "SK", "SI", "HR", "HU", "RO", "BG", "GR", "EE", "LV", "LT", "MT", "CY"],
      },
    ],
    methods: [
      {
        id: "bpost-home",
        carrier: "bpost",
        type: "home",
        label: L("bpost — home delivery", "bpost — thuislevering", "bpost — Hauszustellung", "bpost — livraison à domicile", "bpost — доставка на дом"),
        eta: L("1–2 business days", "1–2 werkdagen", "1–2 Werktage", "1–2 jours ouvrables", "1–2 рабочих дня"),
        rates: { be: 595, benelux: 895, eu1: 1295, eu2: 1695 },
        freeEligible: true,
        enabled: true,
      },
      {
        id: "bpost-pickup",
        carrier: "bpost",
        type: "pickup",
        label: L("bpost — pick-up point", "bpost — afhaalpunt", "bpost — Abholpunkt", "bpost — point d’enlèvement", "bpost — пункт выдачи"),
        eta: L("1–2 business days", "1–2 werkdagen", "1–2 Werktage", "1–2 jours ouvrables", "1–2 рабочих дня"),
        rates: { be: 445, benelux: null, eu1: null, eu2: null },
        freeEligible: true,
        enabled: true,
      },
      {
        id: "dhl-home",
        carrier: "dhl",
        type: "home",
        label: L("DHL — home delivery", "DHL — thuislevering", "DHL — Hauszustellung", "DHL — livraison à domicile", "DHL — доставка на дом"),
        eta: L("1–3 business days", "1–3 werkdagen", "1–3 Werktage", "1–3 jours ouvrables", "1–3 рабочих дня"),
        rates: { be: 645, benelux: 795, eu1: 1195, eu2: 1495 },
        freeEligible: true,
        enabled: true,
      },
      {
        id: "dhl-servicepoint",
        carrier: "dhl",
        type: "pickup",
        label: L("DHL — ServicePoint", "DHL — ServicePoint", "DHL — ServicePoint", "DHL — ServicePoint", "DHL — ServicePoint"),
        eta: L("1–3 business days", "1–3 werkdagen", "1–3 Werktage", "1–3 jours ouvrables", "1–3 рабочих дня"),
        rates: { be: 495, benelux: 695, eu1: 995, eu2: null },
        freeEligible: true,
        enabled: true,
      },
      {
        id: "dhl-express",
        carrier: "dhl",
        type: "express",
        label: L("DHL Express", "DHL Express", "DHL Express", "DHL Express", "DHL Express"),
        eta: L("Next business day", "Volgende werkdag", "Nächster Werktag", "Jour ouvrable suivant", "На следующий рабочий день"),
        rates: { be: 1495, benelux: 1795, eu1: 2495, eu2: 2995 },
        freeEligible: false,
        enabled: true,
      },
    ],
  },
  policies: { returns: null, privacy: null, terms: null },
  // Placeholder prices (confirmed: false): the store sets its real prices in Admin → Settings.
  stringing: {
    enabled: true,
    confirmed: false,
    labour: 1500,
    ownStringLabour: 1500,
    turnaround: null,
    express: { enabled: true, price: 1000, turnaround: null },
    overgrip: { enabled: true, price: 400 },
    stencil: { enabled: true, price: 200 },
    dropOff: { inStore: true, byPost: true },
    returnByPost: { enabled: true, price: 895 },
    instructions: null,
  },
  festive: { newYear: "auto" },
};
