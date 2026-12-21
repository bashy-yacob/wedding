import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd } from "./breadcrumbs";

describe("breadcrumbJsonLd", () => {
  it("starts at the home page and numbers items from 1", () => {
    const ld = breadcrumbJsonLd("https://example.com", [{ name: "שאלות נפוצות", path: "/faq" }]);
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "עד החתונה", item: "https://example.com" },
      { "@type": "ListItem", position: 2, name: "שאלות נפוצות", item: "https://example.com/faq" },
    ]);
  });
});
