export const LOW_STOCK_HOUR = 10;
export const TIME_ZONE = "Europe/Vilnius";

export interface LocalClock {
  date: string;
  hour: number;
}

export function localClock(now: Date, timeZone = TIME_ZONE): LocalClock {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function lowStockDue(clock: LocalClock, lastNotifiedOn: string | null): boolean {
  return clock.hour >= LOW_STOCK_HOUR && lastNotifiedOn !== clock.date;
}

export interface StockItem {
  name: string;
  count: number;
  lowLimit: number;
}

export function lowStockMessage(meds: StockItem[]): { title: string; body: string } | null {
  const low = meds.filter((m) => m.count <= m.lowLimit);
  if (low.length === 0) return null;
  const amount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));
  const list = low.map((m) => `${m.name} (liko ${amount(m.count)})`).join(", ");
  return {
    title: low.length === 1 ? `Baigiasi ${low[0].name}` : "Baigiasi vaistai",
    body: `${list}. Užsuk į vaistinę, kol neatsibodo.`,
  };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface Email {
  subject: string;
  text: string;
  html: string;
}

export function buildEmail(title: string, body: string, url: string, linkLabel: string): Email {
  return {
    subject: title,
    text: `${body}\n\n${linkLabel}: ${url}\n\nAtsibodo`,
    html: [
      `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1c1917">`,
      `<h2 style="margin:0 0 12px">${escapeHtml(title)}</h2>`,
      `<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${escapeHtml(body)}</p>`,
      `<a href="${escapeHtml(url)}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 20px;border-radius:12px;font-weight:600">${escapeHtml(linkLabel)}</a>`,
      `<p style="margin:24px 0 0;color:#78716c;font-size:12px">Atsibodo · Priminimus išjungsi programėlės nustatymuose.</p>`,
      `</div>`,
    ].join(""),
  };
}
