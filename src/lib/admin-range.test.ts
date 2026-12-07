import { describe, expect, it } from "vitest";
import { lastDays, parseDays, pctChange, sumByDays, todayInIsrael } from "./admin-range";

describe("parseDays", () => {
  it("מקבל רק טווחים מוכרים", () => {
    expect(parseDays("7")).toBe(7);
    expect(parseDays("1")).toBe(1);
    expect(parseDays("45")).toBe(30);
    expect(parseDays(undefined)).toBe(30);
    expect(parseDays(["90", "7"])).toBe(90);
  });
});

describe("todayInIsrael / lastDays", () => {
  it("אחרי חצות בישראל זה כבר היום הבא", () => {
    expect(todayInIsrael(new Date("2026-12-06T22:30:00Z"))).toBe("2026-12-07");
  });
  it("ימים אחורה, עם דילוג לתקופה הקודמת", () => {
    const now = new Date("2026-12-07T10:00:00Z");
    expect(lastDays(3, 0, now)).toEqual(["2026-12-07", "2026-12-06", "2026-12-05"]);
    expect(lastDays(2, 3, now)).toEqual(["2026-12-04", "2026-12-03"]);
  });
});

describe("pctChange", () => {
  it("מחשב שינוי ומחזיר null בלי בסיס", () => {
    expect(pctChange(110, 100)).toBe(10);
    expect(pctChange(90, 100)).toBe(-10);
    expect(pctChange(5, 0)).toBeNull();
  });
});

describe("sumByDays", () => {
  it("סוכם רק את הימים שבקבוצה", () => {
    const rows = [
      { day: "2026-12-07", n: 2 },
      { day: "2026-12-06", n: 3 },
      { day: "2026-11-01", n: 50 },
    ];
    expect(sumByDays(rows, ["2026-12-07", "2026-12-06"], (r) => r.n)).toBe(5);
  });
});
