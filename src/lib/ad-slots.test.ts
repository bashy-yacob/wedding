import { describe, expect, it } from "vitest";
import { safeBannerUrl, summarizeCampaigns } from "./ad-slots";

describe("safeBannerUrl", () => {
  it("מקבל רק https מהדומיין של איזיקליק", () => {
    expect(safeBannerUrl("https://easy-click.online/a.jpg")).toBe("https://easy-click.online/a.jpg");
    expect(safeBannerUrl("https://cdn.easy-click.online/a.jpg")).toBe("https://cdn.easy-click.online/a.jpg");
    expect(safeBannerUrl("http://easy-click.online/a.jpg")).toBeNull();
    expect(safeBannerUrl("https://evil.example/easy-click.online.jpg")).toBeNull();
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
      image_url: "new",
      slots: ["header", "story"],
      clicks: 5,
      first_day: "2026-12-01",
      last_day: "2026-12-05",
    });
  });
});
