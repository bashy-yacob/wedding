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

import { monthDays, parsePeriod, prevMonth, recentMonths } from "./admin-range";

describe("חודשים", () => {
  const now = new Date("2026-12-07T10:00:00Z"); // 7.12 בישראל

  it("prevMonth חוצה שנה", () => {
    expect(prevMonth("2026-01")).toBe("2025-12");
    expect(prevMonth("2026-12")).toBe("2026-11");
  });

  it("monthDays עד היום בלבד", () => {
    expect(monthDays("2026-12", "2026-12-07")).toHaveLength(7);
    expect(monthDays("2026-11", "2026-12-07")).toHaveLength(30);
    expect(monthDays("2026-02", "2026-12-07")).toHaveLength(28);
  });

  it("recentMonths", () => {
    expect(recentMonths(3, "2026-01-15")).toEqual(["2026-01", "2025-12", "2025-11"]);
  });

  it("החודש הזה: 1-7 מול 1-7 בחודש הקודם", () => {
    const p = parsePeriod({ month: "this" }, now);
    expect(p.month).toBe("2026-12");
    expect(p.days[0]).toBe("2026-12-07");
    expect(p.days.at(-1)).toBe("2026-12-01");
    expect(p.prev).toEqual([
      "2026-11-07", "2026-11-06", "2026-11-05", "2026-11-04",
      "2026-11-03", "2026-11-02", "2026-11-01",
    ]);
    expect(p.label).toBe("דצמבר 2026 (1-7)");
    expect(p.fetchDays).toBe(37);
  });

  it("חודש קודם: כל נובמבר מול כל אוקטובר", () => {
    const p = parsePeriod({ month: "prev" }, now);
    expect(p.month).toBe("2026-11");
    expect(p.days).toHaveLength(30);
    expect(p.prev).toHaveLength(31);
    expect(p.prev[0]).toBe("2026-10-31");
    expect(p.prev.at(-1)).toBe("2026-10-01");
    expect(p.label).toBe("נובמבר 2026");
    expect(p.prevLabel).toBe("אוקטובר 2026");
  });

  it("חודש ספציפי, וחודש ישן מדי נופל לברירת המחדל", () => {
    expect(parsePeriod({ month: "2026-09" }, now).month).toBe("2026-09");
    expect(parsePeriod({ month: "2020-01" }, now).month).toBeUndefined();
    expect(parsePeriod({ days: "7" }, now).days).toHaveLength(7);
  });
});
