import { afterEach, describe, expect, it, vi } from "vitest";
import { KEY_RE, REF_RE, buildUpayForm, newOrderIds, paymentsOpen, readUpayReport, requestParams } from "./upay";

afterEach(() => vi.unstubAllEnvs());

describe("newOrderIds", () => {
  it("מזהים בפורמט שה-DB והנתיבים מקבלים", () => {
    const { ref, key } = newOrderIds();
    expect(ref).toMatch(REF_RE);
    expect(key).toMatch(KEY_RE);
  });
});

describe("paymentsOpen", () => {
  it("סגור כברירת מחדל, ונפתח רק עם מייל, חיוב אמיתי ופתיחה מפורשת", () => {
    vi.stubEnv("UPAY_EMAIL", "");
    vi.stubEnv("UPAY_LIVE", "");
    vi.stubEnv("UPAY_PUBLIC", "1");
    expect(paymentsOpen()).toBe(false);
    vi.stubEnv("UPAY_EMAIL", "a@b.co");
    expect(paymentsOpen()).toBe(false);
    vi.stubEnv("UPAY_LIVE", "1");
    expect(paymentsOpen()).toBe(true);
    vi.stubEnv("UPAY_PUBLIC", "");
    expect(paymentsOpen()).toBe(false);
  });
});

describe("buildUpayForm", () => {
  it("סכום, כתובות ומצב בדיקה", () => {
    const f = buildUpayForm({ merchantEmail: "a@b.co", live: false, amount: 29, ref: "AH-X", key: "k", baseUrl: "https://x.co" });
    expect(f.fields.amount).toBe("29.00");
    expect(f.fields.livesystem).toBe("0");
    expect(f.fields.ipnurl).toBe("https://x.co/api/upay/ipn/AH-X/k");
  });
});

describe("readUpayReport", () => {
  it("קורא סכום ומזהה, ולא שומר ערכים של שדות לא מוכרים", () => {
    const r = readUpayReport([["amount", "29.00"], ["transactionid", "123456789"], ["cardownerid", "012345678"]]);
    expect(r.amount).toBe(29);
    expect(r.report.values.transactionid).toBe("123456789");
    expect(r.report.names).toContain("cardownerid");
    expect(JSON.stringify(r)).not.toContain("012345678");
  });
  it("מסתיר מספר באורך כרטיס גם בשדה מוכר", () => {
    const r = readUpayReport([["transactionid", "4580123412341234"], ["errordescription", "card 4580123412341234"]]);
    expect(JSON.stringify(r)).not.toContain("4580123412341234");
  });
  it("מזהה הצלחה ודחייה, ולא מנחש כשאין נתון", () => {
    const failed = (p: [string, string][]) => readUpayReport(p).failed;
    expect(failed([["providererrorcode", "0"], ["errordescription", "SUCCESS"]])).toBe(false);
    expect(failed([["providererrorcode", "000"]])).toBe(false);
    expect(failed([["providererrorcode", "33"], ["errordescription", "REFUSED"]])).toBe(true);
    expect(failed([["errordescription", "REFUSED"]])).toBe(true);
    expect(failed([["amount", "29"]])).toBe(false);
  });
  it("הצלחה רק כשהיא מפורשת, ומספר עסקה רק כשהוא תקין", () => {
    const read = (p: [string, string][]) => readUpayReport(p);
    expect(read([["providererrorcode", "0"], ["errordescription", "SUCCESS"]]).success).toBe(true);
    expect(read([["providererrorcode", "0"], ["errordescription", "REFUSED"]]).success).toBe(false);
    expect(read([["providererrorcode", "33"]]).success).toBe(false);
    expect(read([["errordescription", "SUCCESS"]]).success).toBe(false);
    expect(read([["amount", "29"]]).success).toBe(false);
    expect(read([["transactionid", "194477408"]]).tx).toBe("194477408");
    expect(read([["transactionid", "abc"]]).tx).toBeNull();
  });
  it("סכום לא קריא הוא null", () => {
    expect(readUpayReport([["amount", "abc"]]).amount).toBeNull();
    expect(readUpayReport([]).amount).toBeNull();
  });
});

describe("requestParams", () => {
  it("query, טופס ו-JSON", async () => {
    const form = new Request("https://x.co/?a=1", { method: "POST", body: new URLSearchParams({ amount: "29" }) });
    expect(await requestParams(form)).toEqual([["a", "1"], ["amount", "29"]]);
    const json = new Request("https://x.co/", { method: "POST", body: JSON.stringify({ amount: 29, x: { y: 1 } }) });
    expect(await requestParams(json)).toEqual([["amount", "29"]]);
  });
  it("גוף גדול מדי נזרק", async () => {
    const big = new Request("https://x.co/", { method: "POST", body: "a=" + "x".repeat(20000) });
    expect(await requestParams(big)).toEqual([]);
  });
});
