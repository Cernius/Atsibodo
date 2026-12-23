"use client";

import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { useMemo } from "react";
import { dayKey, formatMonth } from "@/lib/dates";
import { periodDayKeys } from "@/lib/logic";
import type { Headache, Intake, Period } from "@/lib/types";
import { LEVELS } from "@/lib/types";

const WEEKDAYS = ["Pr", "An", "Tr", "Ke", "Pe", "Še", "Se"];

export function Calendar({
  month,
  onMonthChange,
  headaches,
  intakes,
  periods,
  predicted,
  today,
  onSelect,
}: {
  month: Date;
  onMonthChange: (month: Date) => void;
  headaches: Headache[];
  intakes: Intake[];
  periods: Period[];
  predicted: string[];
  today: string;
  onSelect: (key: string) => void;
}) {
  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) }),
    [month],
  );
  const byDate = useMemo(() => new Map(headaches.map((h) => [h.date, h])), [headaches]);
  const pillDays = useMemo(() => new Set(intakes.map((i) => i.date)), [intakes]);
  const periodDays = useMemo(() => periodDayKeys(periods), [periods]);
  const predictedDays = useMemo(() => new Set(predicted), [predicted]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button className="rounded-full px-3 py-1 text-2xl" onClick={() => onMonthChange(addMonths(month, -1))} aria-label="Ankstesnis mėnuo">
          ‹
        </button>
        <h2 className="text-lg font-semibold">{formatMonth(month)}</h2>
        <button className="rounded-full px-3 py-1 text-2xl" onClick={() => onMonthChange(addMonths(month, 1))} aria-label="Kitas mėnuo">
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = dayKey(day);
          const headache = byDate.get(key);
          const inMonth = isSameMonth(day, month);
          const isPeriod = periodDays.has(key);
          const isPredicted = !isPeriod && predictedDays.has(key);
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className={[
                "relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm",
                headache ? LEVELS[headache.level].cell : "bg-card",
                inMonth ? "" : "opacity-35",
                key === today ? "ring-2 ring-accent" : "",
                isPredicted ? "outline-2 outline-dashed outline-pink-400 -outline-offset-2" : "",
              ].join(" ")}
            >
              <span className={key === today ? "font-bold" : ""}>{day.getDate()}</span>
              {headache && <span className="text-base leading-none">{LEVELS[headache.level].emoji}</span>}
              <span className="absolute bottom-1 flex gap-0.5">
                {isPeriod && <span className="h-1.5 w-1.5 rounded-full bg-pink-500" />}
                {pillDays.has(key) && <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-pink-500" /> Menkės
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm outline-1 outline-dashed outline-pink-400" /> Spėjamos menkės
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-sky-500" /> Vaistai
        </span>
      </div>
    </div>
  );
}
