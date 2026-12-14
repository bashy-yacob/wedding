import { describe, expect, it } from "vitest";
import {
  VENDOR_PATH_RE,
  categoriesInUse,
  categoryLabel,
  isVendorCategory,
  safeWebsite,
  showCategoryFilter,
  telHref,
  vendorFileName,
  vendorsAudience,
  vendorsLinkLabel,
  spotsLeft,
  LAUNCH_OFFER,
  LAUNCH_PRICE_LINE,
} from "./vendors";

describe("vendors", () => {
  it("מזהה תחומים ומתרגם לתווית", () => {
    expect(isVendorCategory("photo")).toBe(true);
    expect(isVendorCategory("x")).toBe(false);
    expect(categoryLabel("flowers")).toBe("פרחים");
    expect(categoryLabel("nope")).toBe("עוד");
  });
  it("מחזיר רק תחומים שיש בהם ספקים, בסדר הקבוע", () => {
    expect(categoriesInUse([{ category: "music" }, { category: "photo" }, { category: "music" }]).map((c) => c.key))
      .toEqual(["photo", "music"]);
  });
  it("סינון מופיע רק מעל 5 ספקים", () => {
    expect(showCategoryFilter(5)).toBe(false);
    expect(showCategoryFilter(6)).toBe(true);
  });
  it("שם קובץ תואם לבדיקה ב-DB", () => {
    expect(vendorFileName("image/png")).toMatch(VENDOR_PATH_RE);
    expect(vendorFileName("image/jpeg")).toMatch(/\.jpg$/);
    expect(vendorFileName("image/webp")).toMatch(/\.webp$/);
  });
  it("קישור חיוג וקישור אתר בטוחים", () => {
    expect(telHref("050-123 4567")).toBe("tel:0501234567");
    expect(safeWebsite("https://example.com")).toBe("https://example.com/");
    expect(safeWebsite("javascript:alert(1)")).toBeNull();
    expect(safeWebsite(null)).toBeNull();
  });
  it("תווית לפי סוג האירוע", () => {
    expect(vendorsLinkLabel("חתונה")).toBe("ספקים מומלצים לחתונה");
    expect(vendorsLinkLabel("בר מצווה")).toBe("ספקים מומלצים לאירוע");
  });
  it("הכרזת הפתיחה: מקומות שנותרו וקהל הקישור", () => {
    expect(spotsLeft(0)).toBe(10);
    expect(spotsLeft(4)).toBe(6);
    expect(spotsLeft(12)).toBe(0);
    expect(vendorsAudience(0)).toBe("vendors");
    expect(vendorsAudience(1)).toBe("couples");
    expect(LAUNCH_OFFER).toBe("10 העסקים הראשונים מתפרסמים 3 חודשים בחינם");
    expect(LAUNCH_PRICE_LINE).toBe('אחרי 3 החודשים: 49 ש"ח לחודש בלבד, מחיר לרגל ההשקה.');
  });
});
