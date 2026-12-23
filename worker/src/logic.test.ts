import { describe, expect, it } from "vitest";
import { localClock, lowStockDue, lowStockMessage } from "./logic";

describe("localClock", () => {
  it("uses Vilnius time in winter (UTC+2)", () => {
    expect(localClock(new Date("2026-12-23T08:00:00Z"))).toEqual({ date: "2026-12-23", hour: 10 });
  });

  it("uses Vilnius time in summer (UTC+3) and rolls the date", () => {
    expect(localClock(new Date("2026-07-01T21:30:00Z"))).toEqual({ date: "2026-07-02", hour: 0 });
  });
});

describe("lowStockDue", () => {
  it("waits until 10:00", () => {
    expect(lowStockDue({ date: "2026-12-23", hour: 9 }, null)).toBe(false);
  });

  it("fires once per day", () => {
    expect(lowStockDue({ date: "2026-12-23", hour: 10 }, "2026-12-22")).toBe(true);
    expect(lowStockDue({ date: "2026-12-23", hour: 14 }, "2026-12-23")).toBe(false);
  });
});

describe("lowStockMessage", () => {
  it("is empty when stock is fine", () => {
    expect(lowStockMessage([{ name: "A", count: 5, lowLimit: 3 }])).toBeNull();
  });

  it("names a single medicine", () => {
    expect(lowStockMessage([{ name: "Ibuprofenas", count: 2.5, lowLimit: 3 }])).toEqual({
      title: "Baigiasi Ibuprofenas",
      body: "Ibuprofenas (liko 2,5). Užsuk į vaistinę, kol neatsibodo.",
    });
  });

  it("lists several medicines", () => {
    expect(lowStockMessage([{ name: "A", count: 1, lowLimit: 3 }, { name: "B", count: 0, lowLimit: 2 }])?.title).toBe("Baigiasi vaistai");
  });
});
