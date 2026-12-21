import { beforeEach, describe, expect, it, vi } from "vitest";

const { simulate, server } = vi.hoisted(() => { const simulate = vi.fn(); return { simulate, server: { getAccount: vi.fn().mockResolvedValue({}), simulateTransaction: simulate } }; });
vi.mock("./config", () => ({ stellarConfig: { network: "testnet", rpcUrl: "rpc", networkPassphrase: "testnet", contractId: "contract", readSourceAccount: "GREAD" } }));
vi.mock("@stellar/stellar-sdk", () => ({
  Address: { fromString: (value: string) => ({ toScVal: () => ({ address: value }) }) },
  Contract: class { call(method: string, ...args: unknown[]) { return { method, args }; } },
  Networks: { TESTNET: "testnet" },
  TransactionBuilder: class { operation: unknown; addOperation(operation: unknown) { this.operation = operation; return this; } setTimeout() { return this; } build() { return { operation: this.operation }; } },
  nativeToScVal: (value: unknown) => ({ value }),
  rpc: { Server: class { constructor() { return server; } }, Api: { isSimulationError: () => false } },
  scValToNative: (value: unknown) => value,
  xdr: { ScVal: { scvVoid: () => ({ void: true }) } },
}));

import { getFollowingTimeline, isLiked } from "./read-client";

const post = (id: number, author: string, retracted = false) => ({ id, author, body: `post ${id}`, created_at: id, reply_to: null, retracted });

describe("following timeline", () => {
  beforeEach(() => simulate.mockReset());

  it("filters followed authors and retracted posts, scans pages, and sorts newest first", async () => {
    simulate
      .mockResolvedValueOnce({ result: { retval: ["GFOLLOWED"] } })
      .mockResolvedValueOnce({ result: { retval: { posts: [post(4, "GOTHER"), post(3, "GFOLLOWED", true)], next_before: 2 } } })
      .mockResolvedValueOnce({ result: { retval: { posts: [post(2, "GFOLLOWED"), post(1, "GFOLLOWED")], next_before: null } } });
    const result = await getFollowingTimeline("GVIEWER", 5);
    expect(result.following).toEqual(["GFOLLOWED"]);
    expect(result.posts.map(p => p.id)).toEqual([2n, 1n]);
    expect(result.complete).toBe(true);
    expect(simulate).toHaveBeenCalledTimes(3);
  });

  it("reports incomplete pagination when the page bound is reached", async () => {
    simulate
      .mockResolvedValueOnce({ result: { retval: ["GFOLLOWED"] } })
      .mockResolvedValueOnce({ result: { retval: { posts: [post(8, "GFOLLOWED")], next_before: 7 } } });
    const result = await getFollowingTimeline("GVIEWER", 1);
    expect(result.posts.map(p => p.id)).toEqual([8n]);
    expect(result.complete).toBe(false);
  });
});

describe("relationship decoding", () => {
  it("decodes the contract boolean for a viewer and post", async () => {
    simulate.mockClear();
    simulate.mockResolvedValueOnce({ result: { retval: true } });
    await expect(isLiked("GVIEWER", 42n)).resolves.toBe(true);
    expect(simulate).toHaveBeenCalledOnce();
  });
});
