import "server-only";
/**
 * Pick-up point lookup. bpost and DHL both offer location-finder APIs, but they need contract
 * credentials (BPOST_API_KEY / DHL_API_KEY). Until those exist we return clearly labelled demo
 * points so the checkout flow can be tested end-to-end.
 */
export type PickupPointResult = { id: string; carrier: string; name: string; address: string; distance: string; hours: string; demo: boolean };

export async function findPickupPoints(carrier: "bpost" | "dhl", country: string, postalCode: string): Promise<PickupPointResult[]> {
  if (carrier === "bpost" && process.env.BPOST_API_KEY) return bpostLookup(country, postalCode);
  if (carrier === "dhl" && process.env.DHL_API_KEY) return dhlLookup(country, postalCode);
  const pc = postalCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8) || "0000";
  const label = carrier === "bpost" ? "bpost" : "DHL ServicePoint";
  return [1, 2, 3, 4].map((n) => ({
    id: `demo-${carrier}-${pc}-${n}`,
    carrier,
    name: `${label} — Demo point ${n}`,
    address: `Demo address ${n}, ${pc} ${country}`,
    distance: `${(0.4 + n * 0.7).toFixed(1)} km`,
    hours: n % 2 ? "Mon–Sat" : "Mon–Fri",
    demo: true,
  }));
}

/* Integration points — implement with the carrier's official API once credentials are available. */
async function bpostLookup(country: string, postalCode: string): Promise<PickupPointResult[]> {
  // TODO(integration): bpost "Pugo"/ShM point lookup — needs the store's bpost contract details.
  console.warn(`[pickup] BPOST_API_KEY is set but the bpost lookup is not implemented (${country} ${postalCode}).`);
  return [];
}
async function dhlLookup(country: string, postalCode: string): Promise<PickupPointResult[]> {
  // DHL Location Finder (Unified) API: GET https://api.dhl.com/location-finder/v1/find-by-address
  const url = `https://api.dhl.com/location-finder/v1/find-by-address?countryCode=${encodeURIComponent(country)}&postalCode=${encodeURIComponent(postalCode)}&limit=6&locationType=servicepoint`;
  const res = await fetch(url, { headers: { "DHL-API-Key": process.env.DHL_API_KEY! }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const json = (await res.json()) as { locations?: { url: string; name: string; distance: number; place: { address: { streetAddress: string; postalCode: string; addressLocality: string } } }[] };
  return (json.locations ?? []).map((l) => ({
    id: l.url.split("/").pop() ?? l.name,
    carrier: "dhl",
    name: l.name,
    address: `${l.place.address.streetAddress}, ${l.place.address.postalCode} ${l.place.address.addressLocality}`,
    distance: `${(l.distance / 1000).toFixed(1)} km`,
    hours: "",
    demo: false,
  }));
}
