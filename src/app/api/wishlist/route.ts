import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { noStore, sameOrigin } from "@/lib/api";

const ids = async (userId: number) =>
  (await db.select({ id: s.wishlistItems.productId }).from(s.wishlistItems).where(eq(s.wishlistItems.userId, userId)).orderBy(s.wishlistItems.createdAt).all()).map((r) => r.id);

async function auth(req: Request) {
  if (!sameOrigin(req)) return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) } as const;
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) } as const;
  return { user } as const;
}

const One = z.object({ productId: z.number().int().positive() });
const Many = z.object({ ids: z.array(z.number().int().positive()).max(200) });

async function existing(productIds: number[]) {
  if (!productIds.length) return [];
  return (await db.select({ id: s.products.id }).from(s.products).where(inArray(s.products.id, productIds)).all()).map((r) => r.id);
}

export async function GET(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  return NextResponse.json({ ids: await ids(a.user.id) }, { headers: noStore });
}

/** Merge a guest wishlist into the account and return the combined list. */
export async function PUT(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  const body = Many.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const valid = await existing(body.data.ids);
  for (const productId of valid) await db.insert(s.wishlistItems).values({ userId: a.user.id, productId }).onConflictDoNothing().run();
  return NextResponse.json({ ids: await ids(a.user.id) }, { headers: noStore });
}

export async function POST(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  const body = One.safeParse(await req.json().catch(() => null));
  if (!body.success || !(await existing([body.data.productId])).length) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await db.insert(s.wishlistItems).values({ userId: a.user.id, productId: body.data.productId }).onConflictDoNothing().run();
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const a = await auth(req);
  if ("error" in a) return a.error;
  const body = One.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await db.delete(s.wishlistItems).where(and(eq(s.wishlistItems.userId, a.user.id), eq(s.wishlistItems.productId, body.data.productId))).run();
  return NextResponse.json({ ok: true }, { headers: noStore });
}
