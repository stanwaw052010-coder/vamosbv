/**
 * Static brand configuration. Operational details (contacts, shipping rates, socials…)
 * live in the database settings and are editable in Admin → Settings.
 */
export const site = {
  name: "Vamos",
  /** Legal/company details are not in the brief yet — fill them in Admin → Settings. */
  // On Vercel, fall back to the project's production domain when NEXT_PUBLIC_SITE_URL is not set.
  url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000",
  currency: "EUR" as const,
  /** Belgian standard VAT rate, used only to display the VAT share included in prices. */
  vatRate: 0.21,
  demoMode: (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true") !== "false",
  colors: {
    green: "#16291f",
    ball: "#c2d14b",
    cream: "#faf9f2",
  },
};

/** Countries we ship to (brief: Belgium + Europe). ISO 3166-1 alpha-2. */
export const shippingCountries = [
  "BE", "NL", "LU", "FR", "DE", "AT", "IT", "ES", "PT", "IE", "DK", "SE", "FI", "PL", "CZ", "SK",
  "SI", "HR", "HU", "RO", "BG", "GR", "EE", "LV", "LT", "MT", "CY",
] as const;
export type CountryCode = (typeof shippingCountries)[number];
