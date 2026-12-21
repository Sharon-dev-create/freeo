import { describe, expect, it } from "vitest";
import { utf8Bytes, validateBio, validateHandle, validatePost } from "./validation";
describe("registration validation",()=>{
  it("counts UTF-8 bytes rather than JavaScript characters",()=>expect(utf8Bytes("é")).toBe(2));
  it("matches the Soroban handle rules",()=>{expect(validateHandle("alice")).toBeNull();expect(validateHandle("Alice")).not.toBeNull();expect(validateHandle("ab")).not.toBeNull();expect(validateHandle("a".repeat(25))).not.toBeNull();});
  it("allows an optional empty bio and rejects overlong UTF-8 data",()=>{expect(validateBio("")).toBeNull();expect(validateBio("é".repeat(80))).toBeNull();expect(validateBio("é".repeat(81))).not.toBeNull();expect(validateBio("😀".repeat(40))).toBeNull();expect(validateBio("😀".repeat(41))).not.toBeNull();});
  it("rejects empty posts and enforces the 280-byte contract limit",()=>{expect(validatePost("")).not.toBeNull();expect(validatePost("   ")).not.toBeNull();expect(validatePost("hello")).toBeNull();expect(validatePost("é".repeat(141))).not.toBeNull();});
});
