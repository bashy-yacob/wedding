import { describe, expect, it } from "vitest";
import {
  attributionFromSearch,
  cleanTag,
  cleanVisitorId,
  conversionRate,
  parseStoredAttribution,
  referrerHost,
} from "./campaign";

describe("cleanTag", () => {
  it("accepts simple tags and lowercases", () => {
    expect(cleanTag(" EasyClick ")).toBe("easyclick");
    expect(cleanTag("story_v2-a")).toBe("story_v2-a");
  });
  it("rejects junk", () => {
    expect(cleanTag("")).toBeNull();
    expect(cleanTag("<script>")).toBeNull();
    expect(cleanTag("a".repeat(41))).toBeNull();
    expect(cleanTag(null)).toBeNull();
  });
});

describe("attributionFromSearch", () => {
  it("reads source and campaign", () => {
    expect(attributionFromSearch("?utm_source=easyclick&utm_campaign=story", 5)).toEqual({
      source: "easyclick",
      campaign: "story",
      at: 5,
    });
  });
  it("defaults the campaign", () => {
    expect(attributionFromSearch("?utm_source=easyclick", 1)?.campaign).toBe("general");
  });
  it("ignores links without a source", () => {
    expect(attributionFromSearch("?utm_campaign=story")).toBeNull();
    expect(attributionFromSearch("")).toBeNull();
  });
});

describe("parseStoredAttribution", () => {
  const day = 86_400_000;
  it("keeps a fresh attribution", () => {
    const raw = JSON.stringify({ source: "easyclick", campaign: "story", at: 0 });
    expect(parseStoredAttribution(raw, 10 * day)?.campaign).toBe("story");
  });
  it("expires after 30 days", () => {
    const raw = JSON.stringify({ source: "easyclick", campaign: "story", at: 0 });
    expect(parseStoredAttribution(raw, 31 * day)).toBeNull();
  });
  it("survives garbage", () => {
    expect(parseStoredAttribution("{not json")).toBeNull();
    expect(parseStoredAttribution(JSON.stringify({ source: "x" }))).toBeNull();
  });
});

describe("referrerHost", () => {
  it("returns other sites without www", () => {
    expect(referrerHost("https://www.hamenagen.net/page?x=1", "weddingweb-nu.vercel.app")).toBe("hamenagen.net");
  });
  it("ignores our own site and empty referrers", () => {
    expect(referrerHost("https://weddingweb-nu.vercel.app/create", "weddingweb-nu.vercel.app")).toBeNull();
    expect(referrerHost("", "x.com")).toBeNull();
    expect(referrerHost("not a url", "x.com")).toBeNull();
  });
});

describe("misc", () => {
  it("validates visitor ids", () => {
    expect(cleanVisitorId("abc123def456")).toBe("abc123def456");
    expect(cleanVisitorId("short")).toBeNull();
  });
  it("computes conversion", () => {
    expect(conversionRate(3, 40)).toBe(7.5);
    expect(conversionRate(1, 0)).toBeNull();
  });
});
