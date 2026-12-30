import { describe, expect, it } from "vitest";
import { parseStored, upsertEntry, visibleEntries, type MyCountdown } from "./my-countdowns";

const e = (slug: string, date: string, savedAt: number): MyCountdown => ({
  slug,
  token: "tok_12345678",
  names: "משה ושרה",
  eventType: "חתונה",
  date,
  savedAt,
});

describe("upsertEntry", () => {
  it("מעדכן לפי slug ושם את החדש ראשון", () => {
    const list = [e("a", "2027-01-01", 1), e("b", "2027-01-01", 2)];
    const next = upsertEntry(list, e("a", "2027-02-02", 3));
    expect(next.map((x) => x.slug)).toEqual(["a", "b"]);
    expect(next[0].date).toBe("2027-02-02");
  });
  it("שומר עד 10", () => {
    let list: MyCountdown[] = [];
    for (let i = 0; i < 15; i++) list = upsertEntry(list, e(`s${i}`, "2027-01-01", i));
    expect(list).toHaveLength(10);
    expect(list[0].slug).toBe("s14");
  });
});

describe("visibleEntries", () => {
  it("מסתיר אירועים שעברו לפני יותר מ-3 חודשים וממיין מהחדש", () => {
    const list = [
      e("old", "2026-08-01", 5),
      e("recent-past", "2026-10-01", 1),
      e("future", "2027-03-01", 9),
    ];
    expect(visibleEntries(list, "2026-12-07").map((x) => x.slug)).toEqual(["future", "recent-past"]);
  });
  it("ספירה משודרגת נשארת ברשימה גם אחרי 3 חודשים", () => {
    const list = [{ ...e("kept", "2025-01-01", 1), keep: true }, e("old", "2025-01-01", 2)];
    expect(visibleEntries(list, "2026-12-07").map((x) => x.slug)).toEqual(["kept"]);
  });
});

describe("parseStored", () => {
  it("מתעלם מנתונים פגומים או זרים", () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored("not json")).toEqual([]);
    expect(parseStored('{"a":1}')).toEqual([]);
    const good = e("abc", "2027-01-01", 1);
    const bad = { ...good, slug: "../evil" };
    expect(parseStored(JSON.stringify([good, bad, 5]))).toEqual([good]);
  });
});
