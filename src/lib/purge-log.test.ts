import { describe, expect, it } from "vitest";
import { isAutoRunStale, missingAutoNights, toPaths } from "./purge-log";

const at = (s: string) => new Date(s);

describe("isAutoRunStale", () => {
  it("לא מתריע כשאין עדיין ריצות", () => {
    expect(isAutoRunStale(null, at("2026-12-07T10:00:00Z"))).toBe(false);
  });
  it("ריצה מהלילה תקינה", () => {
    expect(isAutoRunStale("2026-12-07T02:00:05Z", at("2026-12-07T20:00:00Z"))).toBe(false);
  });
  it("ריצה מלפני יומיים ישנה", () => {
    expect(isAutoRunStale("2026-12-05T02:00:05Z", at("2026-12-07T10:00:00Z"))).toBe(true);
  });
});

describe("missingAutoNights", () => {
  it("מוצא את הלילות שבהם לא הייתה ריצה אוטומטית", () => {
    const runs = [
      { ran_at: "2026-12-04T02:00:10Z", source: "auto" },
      { ran_at: "2026-12-05T02:00:10Z", source: "auto" },
      { ran_at: "2026-12-06T13:00:00Z", source: "manual" },
    ];
    const missing = missingAutoNights(runs, at("2026-12-07T10:00:00Z"));
    expect(missing.map((d) => d.toISOString())).toEqual([
      "2026-12-07T02:00:00.000Z",
      "2026-12-06T02:00:00.000Z",
    ]);
  });

  it("לא מסמן ימים מלפני הריצה הראשונה ביומן", () => {
    const runs = [{ ran_at: "2026-12-07T02:00:10Z", source: "auto" }];
    expect(missingAutoNights(runs, at("2026-12-07T10:00:00Z"))).toEqual([]);
  });

  it("לא מסמן את הלילה של היום לפני שעבר מועד הריצה", () => {
    const runs = [{ ran_at: "2026-12-06T02:00:10Z", source: "auto" }];
    expect(missingAutoNights(runs, at("2026-12-07T02:30:00Z"))).toEqual([]);
  });

  it("יומן ריק לא מחזיר כלום", () => {
    expect(missingAutoNights([], at("2026-12-07T10:00:00Z"))).toEqual([]);
  });
});

describe("toPaths", () => {
  it("מקבל מחרוזות ואובייקטים ומסנן ריקים", () => {
    expect(toPaths(["a.jpg", { path: "b.jpg" }, null, ""])).toEqual(["a.jpg", "b.jpg"]);
  });
});
