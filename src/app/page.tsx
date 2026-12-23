"use client";

import { startOfMonth } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { Calendar } from "@/components/Calendar";
import { DaySheet } from "@/components/DaySheet";
import { IntakeForm } from "@/components/IntakeForm";
import { LevelPicker } from "@/components/LevelPicker";
import { Button, Card, Sheet } from "@/components/ui";
import { dayKey, formatShortDay, formatTime, monthKey } from "@/lib/dates";
import { formatAmount, intakeDaysInMonth, isOveruse, lowMeds, predictNextPeriod } from "@/lib/logic";
import { logHeadacheNow, saveHeadache, useStore } from "@/lib/store";
import type { Level } from "@/lib/types";
import { LEVELS } from "@/lib/types";

export default function HomePage() {
  const { headaches, intakes, periods, meds, settings } = useStore();
  const today = dayKey(new Date());
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [pillOpen, setPillOpen] = useState(false);

  const todayHeadache = headaches.find((h) => h.date === today) ?? null;
  const low = lowMeds(meds);
  const thisMonth = monthKey(today);
  const overuse = isOveruse(intakes, thisMonth);
  const prediction = predictNextPeriod(periods, today, settings.periodLength);
  const shownMonth = monthKey(dayKey(month));
  const calmMonth = !headaches.some((h) => monthKey(h.date) === shownMonth);

  async function quickLog(level: Level) {
    if (todayHeadache) await saveHeadache({ ...todayHeadache, level: Math.max(todayHeadache.level, level) as Level });
    else await logHeadacheNow(level);
    setQuickOpen(false);
  }

  return (
    <div className="space-y-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Atsibodo</h1>
        {prediction && <p className="text-xs text-muted">Kitos menkės apie {formatShortDay(prediction.start)}</p>}
      </header>

      {todayHeadache ? (
        <Card className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Šiandien nuo {formatTime(todayHeadache.startedAt)}</p>
            <p className="text-lg font-semibold">
              {LEVELS[todayHeadache.level].emoji} {LEVELS[todayHeadache.level].label}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {!todayHeadache.endedAt && (
              <Button variant="ghost" onClick={() => saveHeadache({ ...todayHeadache, endedAt: new Date().toISOString() })}>
                Praėjo
              </Button>
            )}
            <Button variant="ghost" onClick={() => setQuickOpen(true)}>
              Pablogėjo
            </Button>
          </div>
        </Card>
      ) : (
        <button onClick={() => setQuickOpen(true)} className="w-full rounded-3xl bg-gradient-to-br from-orange-400 to-red-500 px-6 py-6 text-2xl font-bold text-white shadow-lg active:scale-[0.98]">
          🤕 Skauda galvą
        </button>
      )}

      <Button variant="ghost" className="w-full" onClick={() => setPillOpen(true)}>
        💊 Išgėriau vaistų
      </Button>

      {low.length > 0 && (
        <Link href="/vaistinele/" className="block">
          <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40">
            <p className="font-semibold">Baigiasi vaistai</p>
            <p className="text-sm">{low.map((m) => `${m.name}: liko ${formatAmount(m.count)}`).join(" · ")}</p>
          </Card>
        </Link>
      )}

      {overuse && (
        <Card className="border-sky-300 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/40">
          <p className="text-sm">
            Šį mėnesį vaistus vartojai {intakeDaysInMonth(intakes, thisMonth)} d. Kai skausmo vaistų geriama 10 ar daugiau dienų per mėnesį, jie patys gali palaikyti galvos
            skausmą. Verta pasitarti su gydytoju.
          </p>
        </Card>
      )}

      <Card>
        <Calendar
          month={month}
          onMonthChange={setMonth}
          headaches={headaches}
          intakes={intakes}
          periods={periods}
          predicted={prediction?.days ?? []}
          today={today}
          onSelect={setSelected}
        />
        {calmMonth && <p className="mt-3 text-center text-sm text-muted">Šį mėnesį galva rami. Taip ir toliau. 🤞</p>}
      </Card>

      <Sheet open={quickOpen} onClose={() => setQuickOpen(false)} title={todayHeadache ? "Kiek dabar skauda?" : "Kaip skauda?"}>
        <LevelPicker value={todayHeadache?.level} onPick={quickLog} />
      </Sheet>

      <Sheet open={pillOpen} onClose={() => setPillOpen(false)} title="Išgėriau vaistų">
        <IntakeForm defaultTime={new Date()} onDone={() => setPillOpen(false)} />
      </Sheet>

      <DaySheet dateKey={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
