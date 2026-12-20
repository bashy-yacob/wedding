import { describe, expect, it } from "vitest";
import { estimateRevenue, safeBannerUrl, slotNetwork, summarizeCampaigns } from "./ad-slots";

describe("safeBannerUrl", () => {
  it("מקבל רק https מהדומיין של איזיקליק", () => {
    expect(safeBannerUrl("https://easy-click.online/a.jpg")).toBe("https://easy-click.online/a.jpg");
    expect(safeBannerUrl("https://cdn.easy-click.online/a.jpg")).toBe("https://cdn.easy-click.online/a.jpg");
    expect(safeBannerUrl("http://easy-click.online/a.jpg")).toBeNull();
    expect(safeBannerUrl("https://evil.example/easy-click.online.jpg")).toBeNull();
    expect(safeBannerUrl("https://cdn.magnetads.co.il/b.png")).toBe("https://cdn.magnetads.co.il/b.png");
    expect(safeBannerUrl("https://magnetads.co.il.evil.example/b.png")).toBeNull();
    expect(safeBannerUrl("not a url")).toBeNull();
    expect(safeBannerUrl(null)).toBeNull();
  });
});

describe("summarizeCampaigns", () => {
  it("מאחד ימים ומיקומים לכל קמפיין", () => {
    const s = summarizeCampaigns([
      { day: "2026-12-01", slot: "header", campaign_id: "a", image_url: "old", clicks: 2 },
      { day: "2026-12-05", slot: "story", campaign_id: "a", image_url: "new", clicks: 3 },
      { day: "2026-12-03", slot: "header", campaign_id: "b", image_url: null, clicks: 9 },
    ]);
    expect(s[0]).toMatchObject({ campaign_id: "b", clicks: 9 });
    expect(s[1]).toEqual({
      campaign_id: "a",
      network: "easyclick",
      image_url: "new",
      slots: ["header", "story"],
      clicks: 5,
      first_day: "2026-12-01",
      last_day: "2026-12-05",
    });
  });
});

describe("רשתות", () => {
  it("מיקום magnet- שייך למגנט וכל השאר לאיזיקליק", () => {
    expect(slotNetwork("magnet-wall")).toBe("magnet");
    expect(slotNetwork("header")).toBe("easyclick");
  });

  it("הכנסה משוערת לפי המחיר של כל רשת", () => {
    expect(
      estimateRevenue([
        { slot: "header", clicks: 4 },
        { slot: "magnet-sky", clicks: 10 },
      ]),
    ).toBeCloseTo(4 * 0.75 + 10 * 0.8);
  });

  it("אותו מזהה קמפיין בשתי רשתות נספר בנפרד", () => {
    const s = summarizeCampaigns([
      { day: "2026-12-01", slot: "header", campaign_id: "1", image_url: null, clicks: 1 },
      { day: "2026-12-01", slot: "magnet-wall", campaign_id: "1", image_url: null, clicks: 2 },
    ]);
    expect(s).toHaveLength(2);
  });
});
