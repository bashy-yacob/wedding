import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canSaveTheme, FREE_THEME_KEYS, ORIGINAL_THEME_KEYS, PREMIUM_THEME_KEYS, THEME_KEYS } from "./themes";

describe("canSaveTheme", () => {
  it("ערכה פתוחה נשמרת תמיד", () => {
    expect(canSaveTheme("classic")).toBe(true);
    expect(canSaveTheme("wreath")).toBe(true);
  });
  it("ערכת שדרוג נשמרת רק אם היא כבר של הספירה", () => {
    expect(canSaveTheme("emerald")).toBe(false);
    expect(canSaveTheme("emerald", "classic")).toBe(false);
    expect(canSaveTheme("emerald", "emerald")).toBe(true);
    expect(canSaveTheme("marble", "emerald")).toBe(false);
  });
  it("ערך לא מוכר נדחה", () => {
    expect(canSaveTheme("nope", "nope")).toBe(false);
    expect(canSaveTheme("constructor")).toBe(false);
  });
});

describe("רשימות הערכות", () => {
  it("מתחלקות לפתוחות ולשדרוג בלי חפיפה", () => {
    expect([...FREE_THEME_KEYS, ...PREMIUM_THEME_KEYS].sort()).toEqual([...THEME_KEYS].sort());
    expect(ORIGINAL_THEME_KEYS).toHaveLength(6);
    expect(PREMIUM_THEME_KEYS).toHaveLength(6);
  });
  it("מסונכרנות עם ה-constraint ב-DB", () => {
    const sql = readFileSync("supabase/migrations/0026_painted_themes.sql", "utf8");
    const list = sql.slice(sql.indexOf("check (theme in"));
    expect((list.match(/'([a-z]+)'/g) ?? []).map((k) => k.slice(1, -1)).sort()).toEqual([...THEME_KEYS].sort());
  });
});
