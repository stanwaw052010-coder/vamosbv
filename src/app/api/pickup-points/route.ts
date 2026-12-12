import { NextResponse, type NextRequest } from "next/server";
import { findPickupPoints } from "@/lib/commerce/pickup";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const carrier = sp.get("carrier") === "dhl" ? "dhl" : "bpost";
  const country = (sp.get("country") ?? "BE").toUpperCase().slice(0, 2);
  const postalCode = (sp.get("postalCode") ?? "").trim().slice(0, 12);
  if (postalCode.length < 3) return NextResponse.json({ points: [] });
  return NextResponse.json({ points: await findPickupPoints(carrier, country, postalCode) });
}
