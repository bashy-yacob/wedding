import { describe, expect, it } from "vitest";
import { lastDays } from "./admin-range";
import { buildWeeks, clickRate, slotRate } from "./weekly";

const now = new Date("2026-12-21T20:00:00Z"); // 21.12 בישראל
const views = (days: string[], n = 100, page = "countdown") => days.map((day) => ({ day, page, views: n }));
const ads = (days: string[], n = 2, slot = "header") => days.map((day) => ({ day, slot, clicks: n }));

describe("clickRate", () => {
  it("שתי ספרות אחרי הנקודה, null בלי כניסות", () => {
    expect(clickRate(119, 9561)).toBe(1.24);
    expect(clickRate(0, 100)).toBe(0);
    expect(clickRate(5, 0)).toBeNull();
  });
});

describe("buildWeeks", () => {
  it("שבעה ימים מלאים, בלי היום", () => {
    const [w, p] = buildWeeks(
      { views: views(lastDays(20, 1, now)), activity: [{ day: "2026-12-21", new_countdowns: 9, new_blessings: 9 }, { day: "2026-12-20", new_countdowns: 3, new_blessings: 4 }], ads: ads(lastDays(20, 0, now)) },
      2,
      now,
    );
    expect(w).toMatchObject({ from: "2026-12-14", to: "2026-12-20", views: 700, countdowns: 3, blessings: 4, clicks: 14, revenue: 10.5, rate: 2 });
    expect(p).toMatchObject({ from: "2026-12-07", to: "2026-12-13" });
  });

  it("אם אתמול עוד לא נמשך, השבוע נגמר יום קודם", () => {
    const [w] = buildWeeks({ views: views(lastDays(20, 2, now)), activity: [], ads: [] }, 1, now);
    expect(w).toMatchObject({ from: "2026-12-13", to: "2026-12-19", views: 700 });
  });

  it("יום חסר בכניסות: בלי סכום ובלי אחוז", () => {
    const days = lastDays(7, 1, now).filter((d) => d !== "2026-12-16");
    const [w] = buildWeeks({ views: views(days), activity: [], ads: ads(lastDays(10, 0, now)) }, 1, now);
    expect(w.views).toBeNull();
    expect(w.rate).toBeNull();
    expect(w.clicks).toBe(14);
  });

  it("שבוע שהתחיל לפני תחילת המדידה של הלחיצות לא נחשב כאפס", () => {
    const [w, p] = buildWeeks({ views: views(lastDays(20, 1, now)), activity: [], ads: ads(lastDays(10, 0, now)) }, 2, now);
    expect(w.clicks).toBe(14);
    expect(p.clicks).toBeNull();
    expect(p.rate).toBeNull();
  });
});

describe("slotRate", () => {
  const days = lastDays(7, 0, now);
  it("מתוך הכניסות לדף של המיקום בלבד, ורק ימים עם נתוני כניסות", () => {
    const v = [...views(lastDays(7, 1, now)), ...views(lastDays(7, 1, now), 900, "home")];
    expect(slotRate("header", ads(lastDays(10, 0, now)), v, days)).toBe(2); // היום לא נספר
  });
  it("מיקום חדש נמדד מהלחיצה הראשונה שלו", () => {
    const a = ads(["2026-12-20", "2026-12-21"], 3, "magnet-wall");
    expect(slotRate("magnet-wall", a, views(lastDays(7, 1, now)), days)).toBe(3);
  });
  it("מיקום לא מוכר או בלי לחיצות: null", () => {
    expect(slotRate("story", ads(days, 1, "story"), views(days), days)).toBeNull();
    expect(slotRate("header", [], views(days), days)).toBeNull();
  });
});
