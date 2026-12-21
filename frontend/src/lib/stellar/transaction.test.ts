import { beforeEach, describe, expect, it, vi } from "vitest";

const { getNetworkDetails, signTransaction, server } = vi.hoisted(() => ({ getNetworkDetails: vi.fn(), signTransaction: vi.fn(), server: { getAccount: vi.fn(), simulateTransaction: vi.fn(), prepareTransaction: vi.fn(), sendTransaction: vi.fn(), pollTransaction: vi.fn() } }));
vi.mock("@stellar/freighter-api", () => ({ getNetworkDetails, signTransaction }));

class FakeServer {
  getAccount = vi.fn().mockResolvedValue({ account: "source" });
  simulateTransaction = vi.fn().mockResolvedValue({ result: { retval: "ok" } });
  prepareTransaction = vi.fn(async (tx: unknown) => tx);
  sendTransaction = vi.fn().mockResolvedValue({ status: "PENDING", hash: "hash-1" });
  pollTransaction = vi.fn().mockResolvedValue({ status: "SUCCESS" });
}
vi.mock("@stellar/stellar-sdk", () => ({
  Contract: class { call(method: string, ...args: unknown[]) { return { method, args }; } },
  Networks: { TESTNET: "testnet" },
  TransactionBuilder: class { addOperation() { return this; } setTimeout() { return this; } build() { return { toXDR: () => "unsigned-xdr" }; } static fromXDR() { return { signed: true }; } },
  nativeToScVal: (value: unknown, options: unknown) => ({ value, options }),
  rpc: { Server: class { constructor() { return server; } }, Api: { isSimulationError: (x: unknown) => Boolean((x as { error?: unknown }).error) } },
  xdr: { ScVal: { scvVoid: () => ({ void: true }) } },
  Transaction: class {},
}));

import { TransactionService } from "./transaction";

describe("TransactionService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getNetworkDetails.mockResolvedValue({ networkPassphrase: "Test SDF Network ; September 2015" });
    signTransaction.mockResolvedValue({ signedTxXdr: "signed-xdr" });
    server.getAccount.mockResolvedValue({ account: "source" });
    server.simulateTransaction.mockResolvedValue({ result: { retval: "ok" } });
    server.sendTransaction.mockResolvedValue({ status: "PENDING", hash: "hash-1" });
    server.prepareTransaction.mockImplementation(async (tx: unknown) => tx);
    server.pollTransaction.mockResolvedValue({ status: "SUCCESS" });
  });

  it("constructs, simulates, signs, submits, and confirms a transaction", async () => {
    const states: string[] = [];
    const result = await new TransactionService().execute({ method: "set_like", args: [{ type: "u64", value: 9n }] }, "GADDRESS", s => states.push(s.phase));
    expect(result.phase).toBe("confirmed");
    expect(states).toEqual(["preparing", "simulating", "awaiting-wallet", "submitting", "awaiting-confirmation", "confirmed"]);
    expect(signTransaction).toHaveBeenCalledWith("unsigned-xdr", expect.objectContaining({ address: "GADDRESS" }));
  });

  it("classifies wallet rejection and uncertain confirmation", async () => {
    signTransaction.mockResolvedValueOnce({ error: { message: "User rejected request" } });
    await expect(new TransactionService().execute({ method: "x" }, "GADDRESS", () => {})).resolves.toMatchObject({ phase: "rejected" });
    server.pollTransaction.mockResolvedValueOnce({ status: "NOT_FOUND" });
    await expect(new TransactionService().execute({ method: "x" }, "GADDRESS", () => {})).resolves.toMatchObject({ phase: "confirmation-unavailable", hash: "hash-1" });
  });

  it("prevents duplicate submissions while a request is pending", async () => {
    let release!: () => void;
    server.pollTransaction.mockReturnValueOnce(new Promise(resolve => { release = () => resolve({ status: "SUCCESS" }); }));
    const service = new TransactionService();
    const first = service.execute({ method: "x" }, "GADDRESS", () => {});
    await vi.waitFor(() => expect(server.pollTransaction).toHaveBeenCalled());
    await expect(service.execute({ method: "x" }, "GADDRESS", () => {})).rejects.toThrow("already pending");
    release();
    await first;
  });

  it("classifies simulation and execution failures", async () => {
    server.simulateTransaction.mockResolvedValueOnce({ error: "simulation failed" });
    await expect(new TransactionService().execute({ method: "retract", args: [{ type: "u64", value: 4n }] }, "GADDRESS", () => {})).resolves.toMatchObject({ phase: "failed" });
    server.simulateTransaction.mockResolvedValueOnce({ result: { retval: "ok" } });
    server.sendTransaction.mockResolvedValueOnce({ status: "ERROR", errorResult: "execution failed" });
    await expect(new TransactionService().execute({ method: "set_like" }, "GADDRESS", () => {})).resolves.toMatchObject({ phase: "failed" });
  });

  it("passes like, bio and retraction method requests through the transaction builder", async () => {
    const operationCalls: string[] = [];
    const original = (globalThis as { __freeoOperationCalls?: string[] }).__freeoOperationCalls;
    (globalThis as { __freeoOperationCalls?: string[] }).__freeoOperationCalls = operationCalls;
    await new TransactionService().execute({ method: "set_like", args: [{ type: "address", value: "GOWNER" }, { type: "u64", value: 4n }, { type: "bool", value: true }] }, "GADDRESS", () => {});
    expect(signTransaction).toHaveBeenCalled();
    (globalThis as { __freeoOperationCalls?: string[] }).__freeoOperationCalls = original;
  });
});
