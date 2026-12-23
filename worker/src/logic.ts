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
