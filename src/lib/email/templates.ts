import "server-only";
import type { Order, OrderItem, StringingJob } from "@/lib/db/schema";
import { hasStringOnRequest, racketName, setupSummary } from "@/lib/stringing/shared";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { fmt, money } from "@/lib/i18n/format";
import { lp } from "@/lib/i18n/paths";
import { site } from "@/config/site";
import { getSettings } from "@/lib/settings";
import { activeProvider } from "@/lib/payments";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function contactLine(d: ReturnType<typeof getDictionary>) {
  const email = (await getSettings()).store.email;
  if (!email) return "";
  const [before, after = ""] = d.email.contactLine.split("{email}");
  return `${esc(before)}<a href="mailto:${esc(email)}" style="color:#35664c">${esc(email)}</a>${esc(after)}<br>`;
}

/** `toStaff`: internal notifications skip the "write to us" line. */
async function layout(body: string, d: ReturnType<typeof getDictionary>, toStaff = false) {
  return `<!doctype html><html><body style="margin:0;background:#f6f5ee;font-family:Helvetica,Arial,sans-serif;color:#16291f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5ee;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fbfaf5;border:1px solid #e3e0d4;border-radius:10px;overflow:hidden">
<tr><td style="background:#1a3125;padding:22px 28px;color:#f6f5ee;font-size:20px;font-weight:700;letter-spacing:4px">VAMOS<span style="display:inline-block;width:9px;height:9px;border-radius:9px;background:#c2d14b;margin-left:8px"></span></td></tr>
<tr><td style="padding:28px">${body}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #ebe8dc;font-size:12px;line-height:1.6;color:#6b7d72">${toStaff ? "" : await contactLine(d)}${esc(d.email.footer)}${site.demoMode && activeProvider() === "demo" ? `<br>${esc(d.email.demoNote)}` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(items: OrderItem[], order: Order, locale: Locale, d: ReturnType<typeof getDictionary>) {
  const rows = items
    .map(
      (i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ebe8dc;font-size:14px">${i.quantity} × ${esc(i.name)}${i.optionLabel ? ` <span style="color:#6b7d72">(${esc(i.optionLabel)})</span>` : ""}</td>
<td align="right" style="padding:8px 0;border-bottom:1px solid #ebe8dc;font-size:14px;white-space:nowrap">${money(i.unitPrice * i.quantity, locale)}</td></tr>`,
    )
    .join("");
  const line = (label: string, v: number, bold = false) =>
    `<tr><td style="padding:6px 0;font-size:14px;${bold ? "font-weight:700" : "color:#3f5449"}">${esc(label)}</td><td align="right" style="padding:6px 0;font-size:14px;${bold ? "font-weight:700" : ""}">${v === 0 && !bold ? esc(d.cart.free) : money(v, locale)}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}${line(d.cart.subtotal, order.subtotal)}${line(d.cart.shipping, order.shippingTotal)}${line(d.cart.total, order.total, true)}</table>`;
}

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#1a3125;color:#f6f5ee;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600">${esc(label)}</a>`;

export function orderUrl(order: Order) {
  const locale = isLocale(order.locale) ? order.locale : "en";
  return `${site.url}${lp(locale, `/order/${order.number}`)}?t=${order.accessToken}`;
}

/**
 * The customer's email for the order. `received`: the order was taken without online payment, so it
 * says the shop will get in touch to arrange payment; otherwise it confirms the payment.
 */
export async function orderConfirmationEmail(order: Order, items: OrderItem[], received = false) {
  const locale = (isLocale(order.locale) ? order.locale : "en") as Locale;
  const d = getDictionary(locale);
  const title = received ? d.email.receivedTitle : d.email.orderTitle;
  const intro = received ? d.email.receivedIntro : d.email.orderIntro;
  const first = order.customerName.split(" ")[0];
  const a = order.shippingAddress;
  const where = order.pickupPoint ? `${order.pickupPoint.name}<br>${esc(order.pickupPoint.address)}` : `${esc(a.fullName)}<br>${esc(a.line1)}${a.line2 ? `<br>${esc(a.line2)}` : ""}<br>${esc(a.postalCode)} ${esc(a.city)}<br>${esc(a.country)}`;
  const body = `<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#35664c;text-transform:uppercase">${esc(d.order.number)} ${esc(order.number)}</p>
<h1 style="margin:0 0 14px;font-size:24px">${esc(title)}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#3f5449">${esc(fmt(intro, { name: first }))}</p>
${itemsTable(items, order, locale, d)}
<p style="margin:22px 0 6px;font-size:12px;letter-spacing:2px;color:#6b7d72;text-transform:uppercase">${esc(order.pickupPoint ? d.order.pickupPoint : d.email.shipTo)}</p>
<p style="margin:0 0 24px;font-size:14px;line-height:1.5">${where}</p>
${button(orderUrl(order), d.email.viewOrder)}`;
  const text = `${title}\n${fmt(intro, { name: first })}\n\n${items.map((i) => `${i.quantity} x ${i.name}${i.optionLabel ? ` (${i.optionLabel})` : ""} — ${money(i.unitPrice * i.quantity, locale)}`).join("\n")}\n${d.cart.total}: ${money(order.total, locale)}\n\n${orderUrl(order)}`;
  return { subject: fmt(received ? d.email.receivedSubject : d.email.orderSubject, { number: order.number }), html: await layout(body, d), text };
}

export async function statusEmail(order: Order) {
  const locale = (isLocale(order.locale) ? order.locale : "en") as Locale;
  const d = getDictionary(locale);
  const status = d.order.statuses[order.status];
  const first = order.customerName.split(" ")[0];
  const tracking = order.trackingNumber ? `<p style="margin:0 0 22px;font-size:15px"><strong>${esc(fmt(d.email.trackingLine, { tracking: order.trackingNumber }))}</strong> · ${esc(order.shippingCarrier)}</p>` : "";
  const body = `<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#35664c;text-transform:uppercase">${esc(d.order.number)} ${esc(order.number)}</p>
<h1 style="margin:0 0 14px;font-size:24px">${esc(status)}</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#3f5449">${esc(fmt(d.email.statusIntro, { name: first, status }))}</p>${tracking}${button(orderUrl(order), d.email.viewOrder)}`;
  const text = `${fmt(d.email.statusIntro, { name: first, status })}${order.trackingNumber ? `\n${fmt(d.email.trackingLine, { tracking: order.trackingNumber })}` : ""}\n${orderUrl(order)}`;
  return { subject: fmt(d.email.statusSubject, { number: order.number }), html: await layout(body, d), text };
}

/** `awaiting`: the order came in without online payment; staff arrange payment and mark it in the admin. */
export async function staffOrderEmail(order: Order, items: OrderItem[], awaiting = false) {
  const d = getDictionary("ru");
  const total = money(order.total, "ru");
  const subject = awaiting ? `Новый заказ ${order.number} — ${total}, ожидает оплаты` : fmt(d.email.staffSubject, { number: order.number, total });
  const intro = awaiting
    ? "Онлайн-оплата не подключена: свяжитесь с покупателем и договоритесь об оплате. Когда деньги придут, нажмите в админке «Отметить оплату» — тогда спишется остаток и покупатель получит подтверждение."
    : d.email.staffIntro;
  const body = `<h1 style="margin:0 0 12px;font-size:22px">${esc(subject)}</h1>
<p style="margin:0 0 18px;font-size:14px;color:#3f5449">${esc(intro)}<br>${esc(order.customerName)} · ${esc(order.email)} · ${esc(order.phone)}<br>${esc(order.shippingMethod)}${order.pickupPoint ? ` → ${esc(order.pickupPoint.name)}` : ""}</p>
${itemsTable(items, order, "ru", d)}
<p style="margin-top:22px">${button(`${site.url}/admin/orders/${order.id}`, "Открыть в админке")}</p>`;
  return { subject, html: await layout(body, d, true), text: `${subject}\n${intro}\n${order.customerName} · ${order.email} · ${order.phone}\n${site.url}/admin/orders/${order.id}` };
}

export async function passwordResetEmail(locale: Locale, name: string, url: string) {
  const d = getDictionary(locale);
  const body = `<h1 style="margin:0 0 14px;font-size:24px">${esc(d.account.resetNewTitle)}</h1>
<p style="margin:0 0 8px;font-size:15px;line-height:1.55;color:#3f5449">${esc(fmt(d.account.hello, { name: name.split(" ")[0] }))}</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.55;color:#3f5449">${esc(d.email.resetIntro)}</p>
${button(url, d.email.resetButton)}
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6b7d72">${esc(d.email.resetIgnore)}</p>`;
  return { subject: d.email.resetSubject, html: await layout(body, d), text: `${d.email.resetIntro}\n\n${url}\n\n${d.email.resetIgnore}` };
}

export async function verifyEmailEmail(locale: Locale, name: string, url: string) {
  const d = getDictionary(locale);
  const intro = fmt(d.email.verifyIntro, { name: name.split(" ")[0] });
  const body = `<h1 style="margin:0 0 14px;font-size:24px">${esc(d.email.verifyTitle)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.55;color:#3f5449">${esc(intro)}</p>
${button(url, d.email.verifyButton)}
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6b7d72">${esc(d.email.verifyIgnore)}</p>`;
  return { subject: d.email.verifySubject, html: await layout(body, d), text: `${d.email.verifyTitle}\n\n${intro}\n\n${url}\n\n${d.email.verifyIgnore}` };
}

export async function contactStaffEmail(m: { name: string; email: string; topic: string | null; orderNumber: string | null; message: string; locale: string }) {
  const d = getDictionary("ru");
  const rows = [
    ["Имя", m.name],
    ["E-mail", m.email],
    ["Тема", m.topic ?? "—"],
    ["Заказ", m.orderNumber ?? "—"],
    ["Язык", m.locale.toUpperCase()],
  ]
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-size:13px;color:#6b7d72">${k}</td><td style="padding:4px 0;font-size:14px">${esc(v)}</td></tr>`)
    .join("");
  const body = `<h1 style="margin:0 0 14px;font-size:22px">${esc(d.email.contactSubject)}</h1><table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>
<p style="margin:18px 0 0;padding:14px 16px;background:#f6f5ee;border-radius:8px;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(m.message)}</p>`;
  return { subject: `${d.email.contactSubject} — ${m.name}`, html: await layout(body, d, true), text: `${m.name} <${m.email}>\n${m.topic ?? ""} ${m.orderNumber ?? ""}\n\n${m.message}` };
}

// ─── Stringing ────────────────────────────────────────────────────────────────

const jobLocale = (j: StringingJob) => (isLocale(j.locale) ? j.locale : "en") as Locale;

export function stringingJobUrl(j: StringingJob) {
  return `${site.url}${lp(jobLocale(j), `/stringing/job/${j.number}`)}?t=${j.accessToken}`;
}

function jobTable(j: StringingJob, locale: Locale, d: ReturnType<typeof getDictionary>) {
  const t = d.stringing;
  const rows = j.items
    .map((i) => {
      const racket = `${i.quantity} × ${esc(racketName(i.racketBrand, i.racketModel))}`;
      const setup = esc(setupSummary(i, t.modeOwn, t.modeAdvice));
      return `<tr><td style="padding:8px 0;border-bottom:1px solid #ebe8dc;font-size:14px">${racket}<br><span style="color:#6b7d72;font-size:13px">${setup}</span></td>
<td align="right" valign="top" style="padding:8px 0;border-bottom:1px solid #ebe8dc;font-size:14px;white-space:nowrap">${money(i.unitPrice * i.quantity, locale)}</td></tr>`;
    })
    .join("");
  const ret = j.returnShipping ? `<tr><td style="padding:6px 0;font-size:14px;color:#3f5449">${esc(t.returnLine)}</td><td align="right" style="padding:6px 0;font-size:14px">${money(j.returnShipping, locale)}</td></tr>` : "";
  // A string on "price on request" is not in the total yet: say so under it.
  const pending =
    j.paymentStatus !== "paid" && hasStringOnRequest(j.items)
      ? `<tr><td colspan="2" style="padding:0 0 8px;font-size:13px;color:#35664c">${esc(t.plusStringNote)}</td></tr>`
      : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}${ret}<tr><td style="padding:8px 0;font-size:14px;font-weight:700">${esc(t.total)}</td><td align="right" style="padding:8px 0;font-size:14px;font-weight:700">${money(j.total, locale)}</td></tr>${pending}</table>`;
}

export async function stringingBookedEmail(j: StringingJob) {
  const locale = jobLocale(j);
  const d = getDictionary(locale);
  const first = j.customerName.split(" ")[0];
  const s = await getSettingsSafe();
  const where = j.dropOff === "store" ? (s.address ? fmt(d.stringing.dropOffStoreAt, { address: s.address }) : d.stringing.dropOffStoreTbc) : d.stringing.dropOffPostText;
  const body = `<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#35664c;text-transform:uppercase">${esc(fmt(d.email.stringingNumberNote, { number: j.number }))}</p>
<h1 style="margin:0 0 14px;font-size:24px">${esc(d.stringing.bookedTitle)}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#3f5449">${esc(fmt(d.email.stringingIntro, { name: first }))}</p>
${jobTable(j, locale, d)}
<p style="margin:18px 0 6px;font-size:14px;line-height:1.5;color:#3f5449">${esc(where)}</p>
<p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#6b7d72">${esc(fmt(d.email.stringingPriceNote, { total: money(j.total, locale) }))}</p>
${button(stringingJobUrl(j), d.email.stringingView)}`;
  const text = `${fmt(d.email.stringingIntro, { name: first })}\n${fmt(d.email.stringingNumberNote, { number: j.number })}\n\n${j.items
    .map((i) => `${i.quantity} x ${racketName(i.racketBrand, i.racketModel)} — ${setupSummary(i, d.stringing.modeOwn, d.stringing.modeAdvice)}`)
    .join("\n")}\n${fmt(d.email.stringingPriceNote, { total: money(j.total, locale) })}${hasStringOnRequest(j.items) ? `\n${d.stringing.plusStringNote}` : ""}\n\n${where}\n${stringingJobUrl(j)}`;
  return { subject: fmt(d.email.stringingSubject, { number: j.number }), html: await layout(body, d), text };
}

export async function stringingStaffEmail(j: StringingJob) {
  const d = getDictionary("ru");
  const how = `${j.dropOff === "store" ? "Сдаст в магазине" : "Пришлёт почтой"} → ${j.returnMethod === "store" ? "заберёт в магазине" : "вернуть почтой"}${j.express ? " · СРОЧНО" : ""}`;
  const body = `<h1 style="margin:0 0 12px;font-size:22px">Новая запись на перетяжку ${esc(j.number)}</h1>
<p style="margin:0 0 18px;font-size:14px;color:#3f5449">${esc(j.customerName)} · ${esc(j.email)} · ${esc(j.phone)}<br>${esc(how)}${j.preferredDate ? `<br>Ожидается: ${esc(j.preferredDate)}` : ""}</p>
${jobTable(j, "ru", d)}
${j.notes ? `<p style="margin:18px 0 0;padding:14px 16px;background:#f6f5ee;border-radius:8px;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(j.notes)}</p>` : ""}
<p style="margin-top:22px">${button(`${site.url}/admin/stringing/${j.id}`, "Открыть в админке")}</p>`;
  return { subject: `Перетяжка ${j.number} — ракеток: ${j.rackets}${j.express ? " (срочно)" : ""}`, html: await layout(body, d, true), text: `${j.number} — ${j.customerName} — ${site.url}/admin/stringing/${j.id}` };
}

export async function stringingStatusEmail(j: StringingJob) {
  const locale = jobLocale(j);
  const d = getDictionary(locale);
  const first = j.customerName.split(" ")[0];
  const status = d.stringing.statuses[j.status];
  const extra = j.status === "ready" ? (j.returnMethod === "post" ? d.email.stringingReadyPost : d.email.stringingReadyStore) : "";
  const tracking = j.trackingNumber ? `<p style="margin:0 0 18px;font-size:15px"><strong>${esc(fmt(d.email.trackingLine, { tracking: j.trackingNumber }))}</strong></p>` : "";
  const body = `<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#35664c;text-transform:uppercase">${esc(fmt(d.email.stringingNumberNote, { number: j.number }))}</p>
<h1 style="margin:0 0 14px;font-size:24px">${esc(status)}</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#3f5449">${esc(fmt(d.email.stringingStatusIntro, { name: first, status }))}${extra ? `<br>${esc(extra)}` : ""}</p>${tracking}
${button(stringingJobUrl(j), d.email.stringingView)}`;
  const text = `${fmt(d.email.stringingStatusIntro, { name: first, status })}${extra ? `\n${extra}` : ""}${j.trackingNumber ? `\n${fmt(d.email.trackingLine, { tracking: j.trackingNumber })}` : ""}\n${stringingJobUrl(j)}`;
  return { subject: fmt(d.email.stringingStatusSubject, { number: j.number, status }), html: await layout(body, d), text };
}

/** Shop address for drop-off instructions (empty until the store fills in its details). */
async function getSettingsSafe() {
  const st = (await getSettings()).store;
  return { address: st.address.trim() };
}

/** Admin → Emails → "Send a test email": proves that this server can deliver mail. */
export async function testEmail(sentBy: string) {
  const d = getDictionary("ru");
  const when = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Brussels" }).format(new Date());
  const body = `<h1 style="margin:0 0 12px;font-size:22px">Отправка писем работает</h1>
<p style="margin:0;font-size:14px;line-height:1.55;color:#3f5449">Это тестовое письмо отправил ${esc(sentBy)} из админки ${esc(site.name)} (${esc(when)}). Подтверждения заказов, письма о перетяжке и ссылки для аккаунтов отправляются так же.</p>`;
  return { subject: `${site.name}: тестовое письмо`, html: await layout(body, d, true), text: `Отправка писем работает. Письмо отправил ${sentBy} из админки ${site.name} (${when}).` };
}
