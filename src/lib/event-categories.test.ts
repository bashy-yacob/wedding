import { describe, expect, it } from "vitest";
import { eventCategory, groupEventTypes, normalizeEventType } from "./event-categories";

describe("normalizeEventType", () => {
  it("משאיר רק אותיות ומוריד כפילויות", () => {
    expect(normalizeEventType("ח-ת-ו-נ-ה!!!")).toBe("חתונה");
    expect(normalizeEventType("חתונהההההה")).toBe("חתונה");
    expect(normalizeEventType("WEDDING")).toBe("weding");
  });
});

describe("eventCategory", () => {
  const cases: [string, string][] = [
    ["חתונה", "wedding"],
    ["חתונה!!!!💍", "wedding"],
    ["-ח-ת-ו-נ-ה-!-!", "wedding"],
    ["החתונה של אילי&נוסבוים!!!!!!!!", "wedding"],
    ["הספירה לחתונה של", "wedding"],
    ["חתונת השנהההה", "wedding"],
    ["WEDDING", "wedding"],
    ["חתונת הזהב", "anniversary"],
    ["חתונה הכסף", "anniversary"],
    ["25 שנות נישואין", "anniversary"],
    ["יום נישואין 13", "anniversary"],
    ["סגירת שידוך", "engagement"],
    ["אירוסין", "engagement"],
    ["בר מצווה", "bar"],
    ["בר מצוה", "bar"],
    ["בת מצוה....", "bat"],
    ["יום הולדת 19", "birthday"],
    ["יומולדת", "birthday"],
    ["יומהולדת", "birthday"],
    ["יומלדת", "birthday"],
    ["יומולתתתתתת", "birthday"],
    ["הספירה ליום ההולדת גיל 11", "birthday"],
    ["היום הולדת שליייי", "birthday"],
    ["לידה ראשונה.", "birth"],
    ["תאריך לידה", "birth"],
    ["הלידההההה", "birth"],
    ["חזרה לעבודה מחופשת לידה", "other"],
    ["מבחן באלגוריתמים", "studies"],
    ["סיום הסמינר", "studies"],
    ["רשיון 6 חדשים", "studies"],
    ["טיסה לאמריקה 🛫🛬", "trip"],
    ["ירח דבש", "trip"],
    ["Winter holidays", "trip"],
    ["חופש הגדול של החיים", "trip"],
    ["???", "other"],
    ["", "other"],
    ["חלאקה", "upsherin"],
    ["חאלקה", "upsherin"],
    ["ספירת הגומר", "studies"],
    ["שבת מחנה", "trip"],
  ];
  it.each(cases)("%s → %s", (text, cat) => {
    expect(eventCategory(text)).toBe(cat);
  });
});

describe("groupEventTypes", () => {
  it("סוכם לפי קטגוריה ושם את 'אחר' בסוף", () => {
    const g = groupEventTypes([
      { value: "חתונה", n: 10 },
      { value: "חתונהההה", n: 2 },
      { value: "???", n: 50 },
      { value: "יומולדת", n: 3 },
    ]);
    expect(g.map((x) => [x.key, x.n])).toEqual([
      ["wedding", 12],
      ["birthday", 3],
      ["other", 50],
    ]);
  });
});
