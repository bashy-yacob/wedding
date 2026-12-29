import { describe, expect, it } from "vitest";
import { isValidUpgradeEmail, UPGRADE_PRICE } from "./upgrade";

describe("isValidUpgradeEmail", () => {
  it("accepts a normal address", () => {
    expect(isValidUpgradeEmail("name@example.com")).toBe(true);
    expect(isValidUpgradeEmail("  name@example.co.il ")).toBe(true);
  });

  it("rejects empty or malformed values", () => {
    expect(isValidUpgradeEmail("")).toBe(false);
    expect(isValidUpgradeEmail("name")).toBe(false);
    expect(isValidUpgradeEmail("name@example")).toBe(false);
    expect(isValidUpgradeEmail("a b@example.com")).toBe(false);
    expect(isValidUpgradeEmail(`${"a".repeat(250)}@x.co`)).toBe(false);
  });
});

describe("isValidPayerName", () => {
  it("2 עד 80 תווים", async () => {
    const { isValidPayerName } = await import("./upgrade");
    expect(isValidPayerName(" א ")).toBe(false);
    expect(isValidPayerName("ישראל ישראלי")).toBe(true);
    expect(isValidPayerName("א".repeat(81))).toBe(false);
  });
});

describe("UPGRADE_PRICE", () => {
  it("is 29", () => {
    expect(UPGRADE_PRICE).toBe(29);
  });
});

describe("giftRecipients", () => {
  it("בחתונה — לחתן ולכלה, באירוע אחר — לבעלי השמחה", async () => {
    const { giftRecipients } = await import("./upgrade");
    expect(giftRecipients("חתונה")).toBe("לחתן ולכלה");
    expect(giftRecipients(undefined)).toBe("לבעלי השמחה");
    expect(giftRecipients("בר מצווה")).toBe("לבעלי השמחה");
  });
});
