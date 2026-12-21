import { beforeEach, describe, expect, it, vi } from "vitest";

const { isLiked } = vi.hoisted(() => ({ isLiked: vi.fn() }));
vi.mock("./read-client", () => ({ isLiked }));

import { clearReactionCache, invalidateReaction, reactionFor } from "./reaction-cache";

describe("reaction cache", () => {
  beforeEach(() => { isLiked.mockReset(); clearReactionCache(); });

  it("deduplicates concurrent reads for the same viewer and post", async () => {
    let resolve!: (value: boolean) => void;
    const pending = new Promise<boolean>(r => { resolve = r; });
    isLiked.mockReturnValueOnce(pending);
    const first = reactionFor("GVIEWER", 7n);
    const second = reactionFor("GVIEWER", 7n);
    expect(first).toBe(second);
    expect(isLiked).toHaveBeenCalledOnce();
    resolve(true);
    await expect(first).resolves.toBe(true);
  });

  it("invalidates a single reaction and supports viewer switching", async () => {
    isLiked.mockResolvedValue(false);
    await reactionFor("GONE", 3n);
    invalidateReaction("GONE", 3n);
    await reactionFor("GONE", 3n);
    await reactionFor("GTWO", 3n);
    expect(isLiked).toHaveBeenCalledTimes(3);
    expect(isLiked).toHaveBeenNthCalledWith(2, "GONE", 3n);
    expect(isLiked).toHaveBeenNthCalledWith(3, "GTWO", 3n);
  });
});
