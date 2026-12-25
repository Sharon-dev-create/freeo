import { describe, expect, it } from "vitest";
import { appreciationMemo, decodeAppreciationMemo } from "./appreciation-counts";
describe("post appreciation protocol memo",()=>{
  it("round-trips minimum, maximum and representative u64 IDs",()=>{for(const id of [0n,1n,9007199254740993n,18446744073709551615n]){const memo=appreciationMemo(id);expect(memo).toMatch(/^freeo:v1:p:[0-9a-z]+$/);expect(decodeAppreciationMemo(memo)).toBe(id);expect(new TextEncoder().encode(memo).length).toBeLessThanOrEqual(28);}});
  it("rejects malformed, noncanonical and unsupported references",()=>{expect(decodeAppreciationMemo("freeo:v0:p:1")).toBeNull();expect(decodeAppreciationMemo("freeo:v1:p:X")).toBeNull();expect(decodeAppreciationMemo("freeo:v1:p:01")).toBeNull();expect(decodeAppreciationMemo("freeo:v1:p:1:2")).toBeNull();expect(()=>appreciationMemo(-1n)).toThrow();expect(()=>appreciationMemo(18446744073709551616n)).toThrow();});
});
