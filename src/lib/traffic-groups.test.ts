import { describe, expect, it } from "vitest";
import { groupRows, lastUtcDays, pageGroup, utcDayRange } from "./traffic-groups";

describe("pageGroup", () => {
  it("ממפה נתיבים וראוטים לקבוצות", () => {
    expect(pageGroup("/")).toBe("home");
    expect(pageGroup("/c/[slug]")).toBe("countdown");
    expect(pageGroup("/c/abc123/wallpaper")).toBe("countdown");
    expect(pageGroup("/c/[slug]/edit")).toBe("create");
    expect(pageGroup("/create")).toBe("create");
    expect(pageGroup("/wallpaper/")).toBe("wallpaper");
    expect(pageGroup("/countdown/[event]")).toBe("landing");
    expect(pageGroup("/policy")).toBe("other");
    expect(pageGroup("Others")).toBe("other");
  });
  it("לא סופר את דף הניהול וה-API", () => {
    expect(pageGroup("/admin/system")).toBeNull();
    expect(pageGroup("/api/cron/purge")).toBeNull();
  });
});

describe("groupRows", () => {
  it("סוכם כמה ראוטים לאותה קבוצה", () => {
    const g = groupRows([
      { route: "/c/[slug]", pageviews: 100, visitors: 80 },
      { route: "/c/[slug]/wallpaper", pageviews: 5, visitors: 4 },
      { route: "/", pageviews: 40, visitors: 30 },
      { route: "/admin", pageviews: 9, visitors: 1 },
    ]);
    expect(g.get("countdown")).toEqual({ views: 105, visitors: 84 });
    expect(g.get("home")).toEqual({ views: 40, visitors: 30 });
    expect(g.has("other")).toBe(false);
  });
});

describe("lastUtcDays", () => {
  it("מתחיל מאתמול", () => {
    expect(lastUtcDays(3, new Date("2026-12-07T10:00:00Z"))).toEqual([
      "2026-12-06",
      "2026-12-05",
      "2026-12-04",
    ]);
  });
});

describe("utcDayRange", () => {
  it("מכסה את כל יום ה-UTC ולא רק את השעה הראשונה", () => {
    expect(utcDayRange("2026-12-09")).toEqual({
      since: "2026-12-09T00:00:00.000Z",
      until: "2026-12-09T23:59:59.999Z",
    });
  });
});
