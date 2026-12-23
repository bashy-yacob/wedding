import { describe, expect, it } from "vitest";
import { daysLeft, sunPosition } from "./painted-days";

describe("painted-days", () => {
  it("סופר ימים שלמים, ומחזיר null ביום האירוע ואחריו", () => {
    const now = Date.parse("2027-01-10T10:00:00Z");
    expect(daysLeft("2027-01-20", null, now)).toBe(9);
    expect(daysLeft("2027-01-10", null, now)).toBeNull();
    expect(daysLeft("2027-01-01", null, now)).toBeNull();
  });
  it("השמש יורדת ככל שמתקרבים, ולא יוצאת מהטווח", () => {
    expect(sunPosition(400)).toBe("0.000");
    expect(sunPosition(60)).toBe("0.500");
    expect(sunPosition(0)).toBe("1.000");
    expect(sunPosition(null)).toBe("1.000");
  });
});
