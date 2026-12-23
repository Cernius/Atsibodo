"use client";

import { subMonths } from "date-fns";
import { useMemo } from "react";
import { Button } from "@/components/ui";
import { dayKey, formatDuration, formatTime } from "@/lib/dates";
import { formatAmount, periodDayKeys } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Level } from "@/lib/types";
import { HELPED_LABELS, LEVELS } from "@/lib/types";

export default function ReportPage() {
  const { headaches, intakes, periods } = useStore();
  const to = dayKey(new Date());
  const from = dayKey(subMonths(new Date(), 3));

  const rows = useMemo(() => {
    const periodDays = periodDayKeys(periods);
    const dates = new Set<string>();
    headaches.filter((h) => h.date >= from && h.date <= to).forEach((h) => dates.add(h.date));
    intakes.filter((i) => i.date >= from && i.date <= to).forEach((i) => dates.add(i.date));
    return [...dates].sort().map((date) => ({
      date,
      headache: headaches.find((h) => h.date === date) ?? null,
      intakes: intakes.filter((i) => i.date === date),
      period: periodDays.has(date),
    }));
  }, [headaches, intakes, periods, from, to]);

  const headacheRows = rows.filter((r) => r.headache);
  const byLevel = ([1, 2, 3] as Level[]).map((level) => headacheRows.filter((r) => r.headache?.level === level).length);
  const intakeDays = rows.filter((r) => r.intakes.length > 0).length;

  return (
    <div className="space-y-4 text-sm">
      <div className="no-print flex items-center justify-between gap-3">
        <p className="text-muted">Bakstelk „Spausdinti“, tada „Bendrinti“ arba „Išsaugoti PDF“.</p>
        <Button onClick={() => window.print()}>Spausdinti</Button>
      </div>

      <header>
        <h1 className="text-xl font-bold">Galvos skausmo dienoraštis</h1>
        <p>
          Laikotarpis: {from} – {to}
        </p>
      </header>

      <section>
        <p>Dienų su galvos skausmu: {headacheRows.length}</p>
        <p>
          Stiprumas: lengvas {byLevel[0]}, vidutinis {byLevel[1]}, stiprus su pykinimu {byLevel[2]}
        </p>
        <p>Dienų su vaistais: {intakeDays}</p>
      </section>

      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            <th className="py-1 pr-2">Data</th>
            <th className="py-1 pr-2">Skausmas</th>
            <th className="py-1 pr-2">Laikas</th>
            <th className="py-1 pr-2">Vaistai</th>
            <th className="py-1">Menst.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.date} className="border-b border-line align-top">
              <td className="py-1 pr-2 whitespace-nowrap">{row.date}</td>
              <td className="py-1 pr-2">{row.headache ? LEVELS[row.headache.level].label : "–"}</td>
              <td className="py-1 pr-2 whitespace-nowrap">
                {row.headache ? formatTime(row.headache.startedAt) : ""}
                {row.headache?.endedAt ? ` (${formatDuration(row.headache.startedAt, row.headache.endedAt)})` : ""}
              </td>
              <td className="py-1 pr-2">
                {row.intakes
                  .map((i) => `${i.name} ${formatAmount(i.amount)} vnt. ${formatTime(i.takenAt)}${i.helped ? ` (${HELPED_LABELS[i.helped].toLowerCase()})` : ""}`)
                  .join("; ")}
              </td>
              <td className="py-1">{row.period ? "taip" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="text-muted">Per 3 mėnesius nieko neužrašyta.</p>}
    </div>
  );
}
