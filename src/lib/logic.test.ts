import { describe, expect, it } from "vitest";
import {
  averageCycle,
  formatAmount,
  helpStats,
  isOveruse,
  lowMeds,
  nearPeriod,
  periodDayKeys,
  periodOn,
  predictNextPeriod,
  summarizeMonth,
} from "./logic";
import type { Headache, Intake, Med, Period } from "./types";

const period = (start: string, length = 6): Period => ({ id: start, start, length });
const intake = (date: string, name = "Ibuprofenas", amount = 1, helped: Intake["helped"] = null): Intake => ({
  id: `${date}-${name}-${Math.random()}`,
  date,
  takenAt: `${date}T10:00:00.000Z`,
  medId: null,
  name,
  amount,
  helped,
});
const headache = (date: string, level: Headache["level"]): Headache => ({ date, level, startedAt: `${date}T08:00:00.000Z`, endedAt: null, note: "" });

describe("periods", () => {
  it("expands a period into its days, across month ends", () => {
    expect([...periodDayKeys([period("2026-01-29", 4)])]).toEqual(["2026-01-29", "2026-01-30", "2026-01-31", "2026-02-01"]);
  });

  it("finds the period a day belongs to", () => {
    const p = period("2026-03-10", 6);
    expect(periodOn([p], "2026-03-15")).toBe(p);
    expect(periodOn([p], "2026-03-16")).toBeNull();
  });

  it("uses 28 days until two starts exist", () => {
    expect(averageCycle([period("2026-01-01")])).toBe(28);
  });

  it("averages the gaps and ignores gaps that look like a missed log", () => {
    expect(averageCycle([period("2026-01-01"), period("2026-01-31"), period("2026-03-02"), period("2026-05-30")])).toBe(30);
  });

  it("predicts the next start after today", () => {
    const prediction = predictNextPeriod([period("2026-01-01"), period("2026-01-31")], "2026-02-10", 6);
    expect(prediction?.start).toBe("2026-03-02");
    expect(prediction?.days).toHaveLength(6);
  });

  it("rolls the prediction forward when logging was skipped", () => {
    expect(predictNextPeriod([period("2026-01-01"), period("2026-01-31")], "2026-04-15", 6)?.start).toBe("2026-05-01");
  });

  it("predicts nothing without data", () => {
    expect(predictNextPeriod([], "2026-01-01", 6)).toBeNull();
  });

  it("counts days around a period as near", () => {
    const p = period("2026-03-10", 6);
    expect(nearPeriod([p], "2026-03-08")).toBe(true);
    expect(nearPeriod([p], "2026-03-17")).toBe(true);
    expect(nearPeriod([p], "2026-03-18")).toBe(false);
  });
});

describe("meds", () => {
  it("flags meds at or under their own limit", () => {
    const meds: Med[] = [
      { id: "a", name: "A", strength: "", count: 3, lowLimit: 3, packSize: 10 },
      { id: "b", name: "B", strength: "", count: 4, lowLimit: 3, packSize: 10 },
      { id: "c", name: "C", strength: "", count: 1.5, lowLimit: 1, packSize: 10 },
    ];
    expect(lowMeds(meds).map((m) => m.id)).toEqual(["a"]);
  });

  it("warns about overuse from 10 distinct days in a month", () => {
    const nine = Array.from({ length: 9 }, (_, i) => intake(`2026-03-${String(i + 1).padStart(2, "0")}`));
    expect(isOveruse([...nine, intake("2026-03-01")], "2026-03")).toBe(false);
    expect(isOveruse([...nine, intake("2026-03-20")], "2026-03")).toBe(true);
  });

  it("formats half tablets the Lithuanian way", () => {
    expect(formatAmount(1)).toBe("1");
    expect(formatAmount(1.5)).toBe("1,5");
  });

  it("collects how well each pill helped", () => {
    const stats = helpStats([intake("2026-03-01", "A", 1, "yes"), intake("2026-03-02", "A", 1, "no"), intake("2026-03-03", "B", 1, null)]);
    expect(stats).toEqual([{ name: "A", yes: 1, some: 0, no: 1 }]);
  });
});

describe("summarizeMonth", () => {
  it("counts levels, pills and headaches near a period", () => {
    const summary = summarizeMonth(
      "2026-03",
      [headache("2026-03-09", 3), headache("2026-03-20", 1), headache("2026-04-01", 2)],
      [intake("2026-03-09", "A", 1), intake("2026-03-09", "A", 0.5), intake("2026-03-20", "B", 1)],
      [period("2026-03-10")],
    );
    expect(summary.headacheDays).toBe(2);
    expect(summary.byLevel).toEqual({ 1: 1, 2: 0, 3: 1 });
    expect(summary.nearPeriodDays).toBe(1);
    expect(summary.intakeDays).toBe(2);
    expect(summary.pills).toEqual([
      { name: "A", amount: 1.5 },
      { name: "B", amount: 1 },
    ]);
  });
});
