"use client";

import type { Level } from "@/lib/types";
import { LEVELS } from "@/lib/types";

export function LevelPicker({ value, onPick }: { value?: Level | null; onPick: (level: Level) => void }) {
  return (
    <div className="grid gap-2">
      {([1, 2, 3] as Level[]).map((level) => (
        <button
          key={level}
          onClick={() => onPick(level)}
          className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg font-semibold ${LEVELS[level].chip} ${value === level ? "ring-4 ring-accent" : ""}`}
        >
          <span className="text-3xl">{LEVELS[level].emoji}</span>
          {LEVELS[level].label}
        </button>
      ))}
    </div>
  );
}
