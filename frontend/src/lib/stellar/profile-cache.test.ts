import { beforeEach, describe, expect, it, vi } from "vitest";

const { getProfile } = vi.hoisted(() => ({ getProfile: vi.fn() }));
vi.mock("./read-client", () => ({ getProfile }));

describe("profile cache recovery", () => {
  beforeEach(() => { getProfile.mockReset(); vi.resetModules(); });

  it("evicts a failed lookup so a retry can recover the registered profile", async () => {
    getProfile.mockRejectedValueOnce(new Error("RPC unavailable")).mockResolvedValueOnce({ owner: "GOWNER", handle: "topgee", bio: "" });
    const { profileForAddress } = await import("./profile-cache");
    await expect(profileForAddress("GOWNER")).rejects.toThrow("RPC unavailable");
    await expect(profileForAddress("GOWNER")).resolves.toEqual({ owner: "GOWNER", handle: "topgee", bio: "" });
    expect(getProfile).toHaveBeenCalledTimes(2);
  });
});
