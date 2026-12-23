export type Level = 1 | 2 | 3;

export type Helped = "yes" | "some" | "no";

export interface Headache {
  date: string;
  level: Level;
  startedAt: string;
  endedAt: string | null;
  note: string;
}

export interface Med {
  id: string;
  name: string;
  strength: string;
  count: number;
  lowLimit: number;
  packSize: number;
}

export interface Intake {
  id: string;
  date: string;
  takenAt: string;
  medId: string | null;
  name: string;
  amount: number;
  helped: Helped | null;
}

export interface Period {
  id: string;
  start: string;
  length: number;
}

export interface Settings {
  periodLength: number;
  emailReminders: boolean;
}

export const LEVELS: Record<Level, { label: string; emoji: string; cell: string; chip: string }> = {
  1: {
    label: "Truputį",
    emoji: "🙂",
    cell: "bg-yellow-200 text-yellow-950 dark:bg-yellow-400/80",
    chip: "bg-yellow-300 text-yellow-950",
  },
  2: {
    label: "Galima gyvent",
    emoji: "😣",
    cell: "bg-orange-300 text-orange-950 dark:bg-orange-500/90",
    chip: "bg-orange-400 text-orange-950",
  },
  3: {
    label: "Apsivemsiu kaip skauda",
    emoji: "🤮",
    cell: "bg-red-500 text-white dark:bg-red-600",
    chip: "bg-red-500 text-white",
  },
};

export const HELPED_LABELS: Record<Helped, string> = {
  yes: "Padėjo",
  some: "Šiek tiek",
  no: "Nepadėjo",
};

export const DEFAULT_PERIOD_LENGTH = 6;
export const DEFAULT_LOW_LIMIT = 3;
export const OVERUSE_DAYS = 10;
export const ASK_AFTER_MS = 2 * 60 * 60 * 1000;
