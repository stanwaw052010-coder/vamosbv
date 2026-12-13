import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { db, schema as s } from "@/lib/db";
import { requireStaff } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";
import { smtpConfigured } from "@/lib/email/send";
import { LOW_STOCK } from "@/lib/admin/guard";
import { site } from "@/config/site";
import { ephemeralStorage, ephemeralUploads } from "@/lib/storage";
import { AdminPage, Card, Pill, Table, ORDER_LABEL, ORDER_TONE, euro, dt } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireStaff();
  const since30 = new Date(Date.now() - 30 * 86400000);
  const paid = (await db
      .select({ revenue: sql<number>`coalesce(sum(${s.orders.total}),0)`, n: count() })
      .from(s.orders)
      .where(and(eq(s.orders.paymentStatus, "paid"), gte(s.orders.createdAt, since30)))
      .get())!;
  const toFulfil = (await db.select({ n: count() }).from(s.orders).where(inArray(s.orders.status, ["paid", "processing"])).get())!.n;
  const awaiting = (await db.select({ n: count() }).from(s.orders).where(eq(s.orders.status, "pending_payment")).get())!.n;
  const customers = (await db.select({ n: count() }).from(s.users).where(eq(s.users.role, "customer")).get())!.n;
  const recent = await db.select().from(s.orders).orderBy(desc(s.orders.createdAt)).limit(8).all();
  const low = await db
    .select({ id: s.productVariants.id, productId: s.products.id, name: s.products.name, sku: s.productVariants.sku, value: s.productVariants.optionValue, stock: s.productVariants.stock, demo: s.products.isDemo })
    .from(s.productVariants)
    .innerJoin(s.products, eq(s.products.id, s.productVariants.productId))
    .where(and(eq(s.products.status, "active"), lte(s.productVariants.stock, LOW_STOCK)))
    .orderBy(s.productVariants.stock)
    .limit(8)
    .all();
  const stringingOpen = (await db.select({ n: count() }).from(s.stringingJobs).where(inArray(s.stringingJobs.status, ["requested", "received", "in_progress"])).get())!.n;
  const stringingReady = (await db.select({ n: count() }).from(s.stringingJobs).where(eq(s.stringingJobs.status, "ready")).get())!.n;
  const demoProducts = (await db.select({ n: count() }).from(s.products).where(eq(s.products.isDemo, true)).get())!.n;
  const unpriced = (await db.select({ n: count() }).from(s.products).where(and(eq(s.products.price, 0), ne(s.products.status, "archived"))).get())!.n;
  const cfg = await getSettings();

  const checklist = [
    { done: !ephemeralStorage && !ephemeralUploads, label: "Keep data: a hosted database (Turso) and photo storage (Vercel Blob), or a server with a persistent disk", href: null },
    { done: !!cfg.store.legalName && !!cfg.store.email && !!cfg.store.address && !!cfg.store.vatNumber, label: "Store details (legal name, address, VAT number, email)", href: "/admin/settings" },
    { done: cfg.stringing.confirmed, label: "Confirm stringing prices and turnaround", href: "/admin/settings#stringing" },
    { done: cfg.shipping.confirmed, label: "Confirm shipping rates and free-delivery threshold", href: "/admin/settings#shipping" },
    { done: !!cfg.policies.returns && !!cfg.policies.terms && !!cfg.policies.privacy, label: "Publish returns policy, terms and privacy policy", href: "/admin/settings#policies" },
    { done: activeProvider() === "stripe", label: "Connect payments (Stripe keys in the server environment)", href: null },
    { done: smtpConfigured(), label: "Connect email delivery (SMTP settings in the server environment)", href: "/admin/emails" },
    { done: !!process.env.INSTAGRAM_ACCESS_TOKEN, label: "Connect Instagram feed (access token)", href: null },
    { done: unpriced === 0, label: `Enter prices and stock for products shown as “price on request” (${unpriced})`, href: "/admin/products" },
    { done: demoProducts === 0, label: `Replace demo catalogue with real products (${demoProducts} demo products left)`, href: "/admin/products?demo=1" },
    { done: !site.demoMode, label: "Switch off demo mode (NEXT_PUBLIC_DEMO_MODE=false)", href: null },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const stats = [
    { label: "Revenue · 30 days", value: euro(paid.revenue), sub: `${paid.n} paid orders` },
    { label: "To fulfil", value: String(toFulfil), sub: "Paid or processing", href: "/admin/orders?status=paid" },
    { label: "Stringing to do", value: String(stringingOpen), sub: `${stringingReady} ready for pick-up`, href: "/admin/stringing" },
    { label: "Awaiting payment", value: String(awaiting), sub: "Not yet paid", href: "/admin/orders?status=pending_payment" },
    { label: "Customers", value: String(customers), sub: "Registered accounts", href: user.role === "admin" ? "/admin/users" : undefined },
  ];

  return (
    <AdminPage title={`Hello, ${user.name.split(" ")[0]}`} description="Overview of orders, stock and what is still needed before launch.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {stats.map((st) => {
          const body = (
            <>
              <p className="text-[0.8125rem] text-ink-mute">{st.label}</p>
              <p className="mt-3 text-[1.9rem] font-medium tracking-[-0.03em] tabular">{st.value}</p>
              <p className="mt-0.5 text-xs text-ink-mute">{st.sub}</p>
            </>
          );
          return st.href ? (
            <Link key={st.label} href={st.href} className="rounded-[10px] border border-line bg-paper p-5 transition-colors hover:border-ink">{body}</Link>
          ) : (
            <div key={st.label} className="rounded-[10px] border border-line bg-paper p-5">{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-sm text-ink-soft hover:text-ink">All orders →</Link>} pad={false}>
            {recent.length ? (
              <table className="admin-table w-full text-sm">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="!text-right">Total</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-[0.8125rem] underline-offset-4 hover:underline">{o.number}</Link></td>
                      <td className="max-w-[12rem] truncate">{o.customerName}</td>
                      <td className="whitespace-nowrap text-ink-mute">{dt(o.createdAt)}</td>
                      <td><Pill tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Pill></td>
                      <td className="text-right tabular">{euro(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-5 text-sm text-ink-mute">No orders yet.</p>
            )}
          </Card>
          <Card title="Low stock" description={`Active variants with ${LOW_STOCK} or fewer in stock.`} actions={<Link href="/admin/inventory?low=1" className="text-sm text-ink-soft hover:text-ink">Inventory →</Link>} pad={false}>
            {low.length ? (
              <Table className="rounded-none border-0">
                <thead><tr><th>Product</th><th>SKU</th><th className="!text-right">Stock</th></tr></thead>
                <tbody>
                  {low.map((v) => (
                    <tr key={v.id}>
                      <td><Link href={`/admin/products/${v.productId}`} className="hover:underline">{v.name}</Link>{v.value && <span className="text-ink-mute"> · {v.value}</span>} {v.demo && <Pill className="ml-1">demo</Pill>}</td>
                      <td className="font-mono text-xs text-ink-mute">{v.sku}</td>
                      <td className="text-right"><Pill tone={v.stock === 0 ? "clay" : "optic"}>{v.stock}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="p-5 text-sm text-ink-mute">All active variants are above the threshold.</p>
            )}
          </Card>
        </div>
        <Card title="Go-live checklist" description={`${doneCount} of ${checklist.length} done`}>
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-court-700" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
          <ul className="space-y-1">
            {checklist.map((c) => {
              const Icon = c.done ? CheckCircle2 : Circle;
              const inner = (
                <>
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${c.done ? "text-court-600" : "text-ink-mute"}`} />
                  <span className={c.done ? "text-ink-mute line-through decoration-ink-mute/40" : ""}>{c.label}</span>
                  {c.href && !c.done && <ArrowRight className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-mute" />}
                </>
              );
              return (
                <li key={c.label}>
                  {c.href && !c.done ? (
                    <Link href={c.href} className="flex gap-3 rounded-[6px] px-2 py-2 text-sm hover:bg-sand/50">{inner}</Link>
                  ) : (
                    <div className="flex gap-3 px-2 py-2 text-sm">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-mute">Keys and passwords are set as server environment variables (see README), never in this panel or in the browser.</p>
        </Card>
      </div>
    </AdminPage>
  );
}
