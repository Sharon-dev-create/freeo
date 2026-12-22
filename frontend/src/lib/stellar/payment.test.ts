import { describe, expect, it } from "vitest";
import { assertPaymentRecipient, parseXlmAmount, stroopsToXlm } from "./payment";

describe("appreciation payment validation", () => {
  it("converts exact decimal XLM to stroops without floating point", () => {
    expect(parseXlmAmount("1.0000001")).toEqual({ stroops: 10000001n, display: "1.0000001" });
    expect(stroopsToXlm(50000000n)).toBe("5");
  });
  it.each(["0", "-1", "1.12345678", "1e2", "1.2.3", ""]) ("rejects unsafe amount %s", value => {
    expect(() => parseXlmAmount(value)).toThrow();
  });
  it("rejects malformed and self recipients", () => {
    expect(() => assertPaymentRecipient("GABC", "not-an-address")).toThrow();
    expect(() => assertPaymentRecipient("GABC", "GABC")).toThrow();
  });
});
