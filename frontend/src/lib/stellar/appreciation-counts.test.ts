import { describe, expect, it } from "vitest";
import { appreciationMemo, decodeAppreciationMemo } from "./appreciation-counts";
describe("post appreciation protocol memo",()=>{
  it("encodes and decodes bigint post IDs losslessly",()=>{const memo=appreciationMemo(9007199254740993n);expect(memo).toBe("freeo:v1:p:9007199254740993");expect(decodeAppreciationMemo(memo)).toBe(9007199254740993n);expect(new TextEncoder().encode(memo).length).toBeLessThanOrEqual(28);});
  it("rejects malformed or unsupported references",()=>{expect(decodeAppreciationMemo("freeo:v0:p:1")).toBeNull();expect(decodeAppreciationMemo("freeo:v1:p:x")).toBeNull();expect(decodeAppreciationMemo("freeo:v1:p:1:2")).toBeNull();});
  it("rejects IDs that cannot fit Stellar text memo limits",()=>{expect(()=>appreciationMemo(10n**40n)).toThrow();});
});
