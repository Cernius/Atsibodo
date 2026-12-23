"use client";

import { parseISO } from "date-fns";
import { useState } from "react";
import { dayKey, daysBetween, formatDay, formatDuration, formatTime } from "@/lib/dates";
import { formatAmount, periodOn } from "@/lib/logic";
import { deleteHeadache, deleteIntake, deletePeriod, rateIntake, saveHeadache, setPeriodLength, startPeriod, useStore } from "@/lib/store";
import type { Headache, Level } from "@/lib/types";
import { LEVELS } from "@/lib/types";
import { IntakeForm } from "./IntakeForm";
import { LevelPicker } from "./LevelPicker";
import { RateButtons } from "./RatePrompt";
import { Button, inputClass, Sheet, Stepper } from "./ui";

function atTime(key: string, time: string): string {
  return parseISO(`${key}T${time}`).toISOString();
}

function defaultMoment(key: string): Date {
  return key === dayKey(new Date()) ? new Date() : parseISO(`${key}T12:00`);
}

export function DaySheet({ dateKey, onClose }: { dateKey: string | null; onClose: () => void }) {
  return (
    <Sheet open={dateKey !== null} onClose={onClose} title={dateKey ? formatDay(dateKey) : ""}>
      {dateKey && <DayContent key={dateKey} dateKey={dateKey} />}
    </Sheet>
  );
}

function DayContent({ dateKey }: { dateKey: string }) {
  const { headaches, intakes, periods, meds, settings } = useStore();
  const headache = headaches.find((h) => h.date === dateKey) ?? null;
  const dayIntakes = intakes.filter((i) => i.date === dateKey);
  const period = periodOn(periods, dateKey);
  const [addingPill, setAddingPill] = useState(false);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="font-semibold">Galva</h3>
        {headache ? (
          <HeadacheEditor headache={headache} />
        ) : (
          <LevelPicker onPick={(level) => saveHeadache({ date: dateKey, level, startedAt: defaultMoment(dateKey).toISOString(), endedAt: null, note: "" })} />
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Vaistai</h3>
          {!addingPill && (
            <Button variant="ghost" onClick={() => setAddingPill(true)}>
              + Vaistai
            </Button>
          )}
        </div>
        {addingPill && <IntakeForm defaultTime={defaultMoment(dateKey)} onDone={() => setAddingPill(false)} />}
        {dayIntakes.length === 0 && !addingPill && <p className="text-sm text-muted">Šią dieną vaistų nevartota.</p>}
        {dayIntakes.map((intake) => (
          <div key={intake.id} className="space-y-2 rounded-2xl border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <p>
                <span className="font-medium">{intake.name}</span> · {formatAmount(intake.amount)} vnt. · {formatTime(intake.takenAt)}
                {!intake.medId && <span className="text-xs text-muted"> (ne iš vaistinėlės)</span>}
              </p>
              <button className="text-sm text-red-600" onClick={() => confirm("Ištrinti? Tabletės grįš į vaistinėlę.") && deleteIntake(intake, meds)}>
                Ištrinti
              </button>
            </div>
            <RateButtons current={intake.helped} onRate={(helped) => rateIntake(intake.id, helped)} />
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold">Menkės</h3>
        {period ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-3">
            <p>
              {daysBetween(period.start, dateKey) + 1}-a diena iš {period.length}
            </p>
            <Stepper value={period.length} onChange={(length) => setPeriodLength(period, length)} min={1} suffix=" d." />
            <button className="text-sm text-red-600" onClick={() => confirm("Ištrinti šias menkes?") && deletePeriod(period.id)}>
              Ištrinti
            </button>
          </div>
        ) : (
          <Button variant="ghost" className="w-full" onClick={() => startPeriod(dateKey, settings.periodLength)}>
            🩸 Menkės prasidėjo
          </Button>
        )}
      </section>
    </div>
  );
}

function HeadacheEditor({ headache }: { headache: Headache }) {
  const [note, setNote] = useState(headache.note);
  const update = (patch: Partial<Headache>) => saveHeadache({ ...headache, ...patch });

  return (
    <div className="space-y-3">
      <LevelPicker value={headache.level} onPick={(level: Level) => update({ level })} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm text-muted">
          Prasidėjo
          <input
            className={inputClass}
            type="time"
            value={formatTime(headache.startedAt)}
            onChange={(e) => e.target.value && update({ startedAt: atTime(headache.date, e.target.value) })}
          />
        </label>
        <label className="text-sm text-muted">
          Praėjo
          {headache.endedAt ? (
            <input
              className={inputClass}
              type="time"
              value={formatTime(headache.endedAt)}
              onChange={(e) => update({ endedAt: e.target.value ? atTime(headache.date, e.target.value) : null })}
            />
          ) : (
            <Button variant="ghost" className="w-full" onClick={() => update({ endedAt: new Date().toISOString() })}>
              Praėjo dabar
            </Button>
          )}
        </label>
      </div>
      {headache.endedAt && <p className="text-sm text-muted">Truko {formatDuration(headache.startedAt, headache.endedAt)}</p>}
      <textarea
        className={inputClass}
        rows={2}
        placeholder="Pastaba (nebūtina)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== headache.note && update({ note })}
      />
      <button className="text-sm text-red-600" onClick={() => confirm(`Ištrinti „${LEVELS[headache.level].label}“?`) && deleteHeadache(headache.date)}>
        Ištrinti galvos skausmą
      </button>
    </div>
  );
}
