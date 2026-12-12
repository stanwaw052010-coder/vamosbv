/** Shipping calculation shared by the cart quote, checkout and the Delivery page. Pure — safe on client and server. */
import { tr, type Locale } from "@/lib/i18n/config";
import type { ShippingConfig, ShippingMethod } from "@/lib/settings-schema";

export function zoneFor(cfg: ShippingConfig, country: string) {
  return cfg.zones.find((z) => z.countries.includes(country.toUpperCase())) ?? null;
}

export type ShippingOption = {
  id: string;
  carrier: ShippingMethod["carrier"];
  type: ShippingMethod["type"];
  label: string;
  eta: string;
  /** Price after the free-shipping rule, in cents. */
  price: number;
  basePrice: number;
  free: boolean;
};

export function shippingOptions(cfg: ShippingConfig, country: string, subtotal: number, locale: Locale): ShippingOption[] {
  const zone = zoneFor(cfg, country);
  if (!zone) return [];
  const freeApplies = cfg.freeShippingThreshold != null && subtotal >= cfg.freeShippingThreshold;
  return cfg.methods
    .filter((m) => m.enabled && m.rates[zone.id] != null)
    .map((m) => {
      const base = m.rates[zone.id]!;
      const free = freeApplies && m.freeEligible;
      return { id: m.id, carrier: m.carrier, type: m.type, label: tr(m.label, locale), eta: tr(m.eta, locale), price: free ? 0 : base, basePrice: base, free };
    })
    .sort((a, b) => a.price - b.price);
}

/** Cheapest standard (non-express) rate for a country, before the free-shipping rule. */
export function cheapestRate(cfg: ShippingConfig, country = "BE") {
  const zone = zoneFor(cfg, country);
  if (!zone) return null;
  const rates = cfg.methods.filter((m) => m.enabled && m.type !== "express").map((m) => m.rates[zone.id]).filter((r): r is number => r != null);
  return rates.length ? Math.min(...rates) : null;
}

/** VAT share included in a gross price (prices are VAT-inclusive). */
export function includedVat(gross: number, rate: number) {
  return Math.round(gross - gross / (1 + rate));
}
