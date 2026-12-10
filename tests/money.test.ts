import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyCompact, parseMoneyToMinor } from "@/lib/money";

describe("parseMoneyToMinor", () => {
  it("parses what people type", () => {
    expect(parseMoneyToMinor("2500")).toBe(250000);
    expect(parseMoneyToMinor("2,500.5")).toBe(250050);
    expect(parseMoneyToMinor("$1,200")).toBe(120000);
    expect(parseMoneyToMinor(" 99.99 ")).toBe(9999);
    expect(parseMoneyToMinor("")).toBe(0);
  });
  it("rejects nonsense and negatives", () => {
    expect(parseMoneyToMinor("abc")).toBeNull();
    expect(parseMoneyToMinor("-50")).toBeNull();
    expect(parseMoneyToMinor("1.234")).toBeNull();
    expect(parseMoneyToMinor("1e9")).toBeNull();
    expect(parseMoneyToMinor("99999999999")).toBeNull();
  });
  it("avoids float rounding errors", () => {
    expect(parseMoneyToMinor("0.29")).toBe(29);
    expect(parseMoneyToMinor("19.99")).toBe(1999);
  });
});

describe("formatMoney", () => {
  it("formats per currency", () => {
    expect(formatMoney(680000, "USD")).toBe("$6,800");
    expect(formatMoney(9999, "USD")).toBe("$99.99");
    expect(formatMoney(1250000000, "INR")).toBe("₹1,25,00,000");
    expect(formatMoney(100000, "GBP")).toBe("£1,000");
  });
  it("has a compact form for headlines", () => {
    expect(formatMoneyCompact(1570000, "USD")).toBe("$15.7K");
  });
});
