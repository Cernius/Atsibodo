"use client";

import { useEffect, useState } from "react";
import { formatTime } from "@/lib/dates";
import { formatAmount } from "@/lib/logic";
import { rateIntake, useStore } from "@/lib/store";
import type { Helped } from "@/lib/types";
import { HELPED_LABELS } from "@/lib/types";
import { Sheet } from "./ui";

export function RatePrompt() {
  const { intakes } = useStore();
  const [targetId, setTargetId] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setTargetId(new URLSearchParams(window.location.search).get("ivertinti"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const intake = intakes.find((i) => i.id === targetId) ?? null;

  function close() {
    const url = new URL(window.location.href);
    url.searchParams.delete("ivertinti");
    window.history.replaceState(null, "", url);
    setTargetId(null);
  }

  async function rate(helped: Helped) {
    if (!intake) return;
    await rateIntake(intake.id, helped);
    close();
  }

  return (
    <Sheet open={intake !== null} onClose={close} title="Ar padėjo?">
      {intake && <RateButtons label={`${intake.name} · ${formatAmount(intake.amount)} vnt. · ${formatTime(intake.takenAt)}`} current={intake.helped} onRate={rate} />}
    </Sheet>
  );
}

export function RateButtons({ label, current, onRate }: { label?: string; current: Helped | null; onRate: (helped: Helped) => void }) {
  const options: { value: Helped; emoji: string }[] = [
    { value: "yes", emoji: "👍" },
    { value: "some", emoji: "🤏" },
    { value: "no", emoji: "👎" },
  ];
  return (
    <div className="space-y-3">
      {label && <p className="text-muted">{label}</p>}
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onRate(option.value)}
            className={`rounded-xl border px-2 py-3 text-sm ${current === option.value ? "border-accent bg-accent/10 font-semibold" : "border-line"}`}
          >
            <span className="block text-2xl">{option.emoji}</span>
            {HELPED_LABELS[option.value]}
          </button>
        ))}
      </div>
    </div>
  );
}
