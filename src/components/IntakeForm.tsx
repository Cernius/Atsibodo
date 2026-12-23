"use client";

import { parseISO } from "date-fns";
import { useState } from "react";
import { toLocalInputValue } from "@/lib/dates";
import { formatAmount } from "@/lib/logic";
import { addIntake, useStore } from "@/lib/store";
import { Button, inputClass, Stepper } from "./ui";

const OTHER = "__other";

export function IntakeForm({ defaultTime, onDone }: { defaultTime: Date; onDone: () => void }) {
  const { meds } = useStore();
  const [medId, setMedId] = useState(meds[0]?.id ?? OTHER);
  const [otherName, setOtherName] = useState("");
  const [amount, setAmount] = useState(1);
  const [time, setTime] = useState(toLocalInputValue(defaultTime.toISOString()));
  const [busy, setBusy] = useState(false);

  const med = meds.find((m) => m.id === medId);
  const name = med ? med.name : otherName.trim();
  const valid = name.length > 0 && amount > 0 && time.length > 0;

  async function save() {
    if (!valid) return;
    setBusy(true);
    try {
      await addIntake({ takenAt: parseISO(time), medId: med ? med.id : null, name, amount });
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-line p-3">
      <select className={inputClass} value={medId} onChange={(e) => setMedId(e.target.value)}>
        {meds.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
            {m.strength ? ` ${m.strength}` : ""} (liko {formatAmount(m.count)})
          </option>
        ))}
        <option value={OTHER}>Kitas vaistas (ne iš vaistinėlės)</option>
      </select>
      {!med && <input className={inputClass} placeholder="Vaisto pavadinimas" value={otherName} onChange={(e) => setOtherName(e.target.value)} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stepper value={amount} onChange={setAmount} step={0.5} min={0.5} suffix=" vnt." />
        <input className="rounded-xl border border-line bg-transparent px-3 py-2" type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <Button onClick={save} disabled={!valid || busy} className="w-full">
        Išgėriau
      </Button>
    </div>
  );
}
