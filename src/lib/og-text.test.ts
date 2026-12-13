import { describe, it, expect } from "vitest";
import { rtlTokens } from "./og-text";

describe("rtlTokens", () => {
  it("הופך כל מילה עברית בתוכה ושומר על סדר הקריאה", () => {
    expect(rtlTokens("עד החתונה")).toEqual(["דע", "הנותחה"]);
  });

  it("משאיר מספרים בסדר הרגיל", () => {
    expect(rtlTokens("נשארו 120 ימים")).toEqual(["וראשנ", "120", "םימי"]);
  });

  it("תאריך לועזי עם ספרות ושם חודש", () => {
    expect(rtlTokens("13 בדצמבר 2026")).toEqual(["13", "רבמצדב", "2026"]);
  });

  it("שם באנגלית נשאר יחידה אחת כמו שהוא", () => {
    expect(rtlTokens("David & Sarah")).toEqual(["David & Sarah"]);
  });

  it("גרשיים וסימן קריאה נשארים בצד הנכון", () => {
    expect(rtlTokens("ט״ו בשבט")).toEqual(["ו״ט", "טבשב"]);
    expect(rtlTokens("מזל טוב!")).toEqual(["לזמ", "!בוט"]);
  });

  it("ניקוד נשאר צמוד לאות", () => {
    // בסדר הציור: ם, חולם+ו, ל, שין+קמץ+ש — כל סימן צמוד לאות שלו.
    const word = "\u05E9\u05B8\u05C1\u05DC\u05D5\u05B9\u05DD";
    expect(rtlTokens(word)).toEqual([
      "\u05DD\u05B9\u05D5\u05DC\u05C1\u05B8\u05E9",
    ]);
  });

  it("מתעלם מתווי בקרת כיוון", () => {
    expect(rtlTokens("‏13 בדצמבר‏")).toEqual(["13", "רבמצדב"]);
  });

  it("מחזיר מערך ריק לטקסט ריק", () => {
    expect(rtlTokens("")).toEqual([]);
  });
});
