"use client";

import { addMonths, startOfMonth } from "date-fns";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui";
import { dayKey, formatMonth, monthKey } from "@/lib/dates";
import { formatAmount, helpStats, summarizeMonth } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Level } from "@/lib/types";
import { LEVELS, OVERUSE_DAYS } from "@/lib/types";

export default function SummaryPage() {
  const { headaches, intakes, periods } = useStore();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const summary = summarizeMonth(monthKey(dayKey(month)), headaches, intakes, periods);
  const help = useMemo(() => helpStats(intakes), [intakes]);
  const history = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const m = addMonths(startOfMonth(new Date()), i - 5);
        return { label: formatMonth(m).slice(0, 3), ...summarizeMonth(monthKey(dayKey(m)), headaches, intakes, periods) };
      }),
    [headaches, intakes, periods],
  );
  const maxDays = Math.max(1, ...history.map((h) => h.headacheDays));

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Suvestinė</h1>
        <Link href="/ataskaita/" className="rounded-xl border border-line px-3 py-2 text-sm">
          Siųsti gydytojui
        </Link>
      </header>

      <div className="flex items-center justify-between">
        <button className="rounded-full px-3 py-1 text-2xl" onClick={() => setMonth(addMonths(month, -1))} aria-label="Ankstesnis mėnuo">
          ‹
        </button>
        <h2 className="text-lg font-semibold">{formatMonth(month)}</h2>
        <button className="rounded-full px-3 py-1 text-2xl" onClick={() => setMonth(addMonths(month, 1))} aria-label="Kitas mėnuo">
          ›
        </button>
      </div>

      <Card className="space-y-3">
        <p className="text-3xl font-bold">
          {summary.headacheDays} <span className="text-base font-normal text-muted">d. skaudėjo galvą</span>
        </p>
        {([3, 2, 1] as Level[]).map((level) => (
          <div key={level} className="flex items-center justify-between">
            <span>
              {LEVELS[level].emoji} {LEVELS[level].label}
            </span>
            <span className="font-semibold tabular-nums">{summary.byLevel[level]}</span>
          </div>
        ))}
        <p className="text-sm text-muted">Iš jų per menkes ar 2 d. aplink: {summary.nearPeriodDays}</p>
      </Card>

      <Card className="space-y-2">
        <p className="font-semibold">Vaistai</p>
        <p className={summary.intakeDays >= OVERUSE_DAYS ? "font-semibold text-sky-700 dark:text-sky-400" : "text-sm text-muted"}>
          Vaistus vartojai {summary.intakeDays} d. (verta neviršyti {OVERUSE_DAYS - 1} d. per mėnesį)
        </p>
        {summary.pills.length === 0 && <p className="text-sm text-muted">Šį mėnesį be vaistų. Šaunu.</p>}
        {summary.pills.map((pill) => (
          <div key={pill.name} className="flex justify-between">
            <span>{pill.name}</span>
            <span className="tabular-nums">{formatAmount(pill.amount)} vnt.</span>
          </div>
        ))}
      </Card>

      <Card className="space-y-2">
        <p className="font-semibold">Pastarieji 6 mėnesiai</p>
        <div className="flex h-32 items-end gap-2">
          {history.map((h) => (
            <div key={h.month} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs tabular-nums">{h.headacheDays}</span>
              <div className="w-full rounded-t-md bg-orange-400" style={{ height: `${(h.headacheDays / maxDays) * 80}px` }} />
              <span className="text-xs text-muted">{h.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-2">
        <p className="font-semibold">Kas padeda</p>
        {help.length === 0 && <p className="text-sm text-muted">Dar nėra įvertinimų. Po vaistų atsakyk į „Ar padėjo?“.</p>}
        {help.map((row) => (
          <div key={row.name} className="flex justify-between gap-2">
            <span>{row.name}</span>
            <span className="text-sm tabular-nums">
              👍 {row.yes} · 🤏 {row.some} · 👎 {row.no}
            </span>
          </div>
        ))}
      </Card>
    </div>
  );
}
