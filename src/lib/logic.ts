import { daysBetween, monthKey, shiftKey } from "./dates";
import type { Headache, Helped, Intake, Level, Med, Period } from "./types";
import { OVERUSE_DAYS } from "./types";

const DEFAULT_CYCLE = 28;
const MIN_CYCLE = 15;
const MAX_CYCLE = 60;

export function periodDayKeys(periods: Period[]): Set<string> {
  const keys = new Set<string>();
  for (const period of periods) {
    for (let i = 0; i < period.length; i++) keys.add(shiftKey(period.start, i));
  }
  return keys;
}

export function periodOn(periods: Period[], key: string): Period | null {
  for (const period of periods) {
    const offset = daysBetween(period.start, key);
    if (offset >= 0 && offset < period.length) return period;
  }
  return null;
}

export function averageCycle(periods: Period[]): number {
  const starts = periods.map((p) => p.start).sort();
  const gaps: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const gap = daysBetween(starts[i - 1], starts[i]);
    if (gap >= MIN_CYCLE && gap <= MAX_CYCLE) gaps.push(gap);
  }
  const recent = gaps.slice(-6);
  if (recent.length === 0) return DEFAULT_CYCLE;
  return Math.round(recent.reduce((sum, gap) => sum + gap, 0) / recent.length);
}

export function predictNextPeriod(periods: Period[], today: string, length: number): { start: string; days: string[] } | null {
  if (periods.length === 0) return null;
  const cycle = averageCycle(periods);
  const last = periods.map((p) => p.start).sort().at(-1)!;
  let start = shiftKey(last, cycle);
  while (daysBetween(today, start) < 0) start = shiftKey(start, cycle);
  const days = Array.from({ length }, (_, i) => shiftKey(start, i));
  return { start, days };
}

export function lowMeds(meds: Med[]): Med[] {
  return meds.filter((med) => med.count <= med.lowLimit);
}

export function intakeDaysInMonth(intakes: Intake[], month: string): number {
  return new Set(intakes.filter((i) => monthKey(i.date) === month).map((i) => i.date)).size;
}

export function isOveruse(intakes: Intake[], month: string): boolean {
  return intakeDaysInMonth(intakes, month) >= OVERUSE_DAYS;
}

export function nearPeriod(periods: Period[], key: string, margin = 2): boolean {
  return periods.some((p) => {
    const offset = daysBetween(p.start, key);
    return offset >= -margin && offset < p.length + margin;
  });
}

export interface MonthSummary {
  month: string;
  headacheDays: number;
  byLevel: Record<Level, number>;
  nearPeriodDays: number;
  intakeDays: number;
  pills: { name: string; amount: number }[];
}

export function summarizeMonth(month: string, headaches: Headache[], intakes: Intake[], periods: Period[]): MonthSummary {
  const monthHeadaches = headaches.filter((h) => monthKey(h.date) === month);
  const byLevel: Record<Level, number> = { 1: 0, 2: 0, 3: 0 };
  for (const h of monthHeadaches) byLevel[h.level]++;
  const pillTotals = new Map<string, number>();
  for (const intake of intakes.filter((i) => monthKey(i.date) === month)) {
    pillTotals.set(intake.name, (pillTotals.get(intake.name) ?? 0) + intake.amount);
  }
  return {
    month,
    headacheDays: monthHeadaches.length,
    byLevel,
    nearPeriodDays: monthHeadaches.filter((h) => nearPeriod(periods, h.date)).length,
    intakeDays: intakeDaysInMonth(intakes, month),
    pills: [...pillTotals.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  };
}

export interface HelpStats {
  name: string;
  yes: number;
  some: number;
  no: number;
}

export function helpStats(intakes: Intake[]): HelpStats[] {
  const stats = new Map<string, HelpStats>();
  for (const intake of intakes) {
    if (!intake.helped) continue;
    const row = stats.get(intake.name) ?? { name: intake.name, yes: 0, some: 0, no: 0 };
    row[intake.helped as Helped]++;
    stats.set(intake.name, row);
  }
  return [...stats.values()].sort((a, b) => b.yes + b.some + b.no - (a.yes + a.some + a.no));
}

export function formatAmount(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(1).replace(".", ",");
}
