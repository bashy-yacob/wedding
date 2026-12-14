import { describe, expect, it } from "vitest";
import { endsSoon, inquiryForwardText, isExpired, vendorReportText } from "./vendor-report";

describe("vendor-report", () => {
  it("דוח חודשי כולל את כל המספרים", () => {
    const t = vendorReportText("צילום אור", "דצמבר 2026", { impressions: 1200, page_views: 80, phone: 10, site: 5, inquiries: 3 });
    expect(t).toContain("צילום אור");
    expect(t).toContain("1,200");
    expect(t).toContain("80 אנשים");
    expect(t).toContain("15 לחצו");
    expect(t).toContain("3 השאירו");
  });
  it("העברת פנייה בלי שדות ריקים", () => {
    const { subject, body } = inquiryForwardText({ vendor_name: "א", name: "משה", phone: "050", event_date: null, message: null });
    expect(subject).toContain("משה");
    expect(body).not.toContain("תאריך");
    expect(body).not.toContain("הודעה");
  });
  it("תוקף שמסתיים בקרוב ותוקף שעבר", () => {
    expect(endsSoon("2026-12-20", "2026-12-14")).toBe(true);
    expect(endsSoon("2026-12-30", "2026-12-14")).toBe(false);
    expect(endsSoon("2026-12-10", "2026-12-14")).toBe(false);
    expect(endsSoon(null, "2026-12-14")).toBe(false);
    expect(isExpired("2026-12-13", "2026-12-14")).toBe(true);
    expect(isExpired("2026-12-14", "2026-12-14")).toBe(false);
  });
});
