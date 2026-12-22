import { describe, expect, it } from "vitest";
import { walletMutationReady } from "./wallet-state";

const profile = { owner: "GOWNER", handle: "owner", bio: "" };
describe("wallet mutation readiness", () => {
  it("requires address, connected status, restored profile and completed lookup", () => {
    expect(walletMutationReady({ address: "GOWNER", status: "initializing", profile: null, profileLoading: true })).toBe(false);
    expect(walletMutationReady({ address: "GOWNER", status: "wrong-network", profile, profileLoading: false })).toBe(false);
    expect(walletMutationReady({ address: "GOWNER", status: "connected", profile: null, profileLoading: false })).toBe(false);
    expect(walletMutationReady({ address: "GOWNER", status: "connected", profile, profileLoading: true })).toBe(false);
    expect(walletMutationReady({ address: "GOWNER", status: "profile-error", profile: null, profileLoading: false })).toBe(false);
    expect(walletMutationReady({ address: "GOWNER", status: "connected", profile, profileLoading: false })).toBe(true);
  });

  it("rejects disconnected and intentionally cleared sessions", () => {
    expect(walletMutationReady({ address: null, status: "idle", profile: null, profileLoading: false })).toBe(false);
    expect(walletMutationReady({ address: null, status: "idle", profile, profileLoading: false })).toBe(false);
  });
});
