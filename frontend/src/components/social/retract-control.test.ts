import { describe, expect, it, vi } from "vitest";
vi.mock("@/components/ui/button", () => ({ Button: () => null }));
vi.mock("@/providers/wallet-provider", () => ({ useWallet: () => ({}) }));
vi.mock("@/lib/stellar", () => ({ markRetracted: vi.fn(), TransactionService: class {} }));
import { canRetract } from "./retract-control";

describe("post retraction ownership", () => {
  it("allows only the connected author", () => {
    expect(canRetract("GAUTHOR", "GAUTHOR")).toBe(true);
    expect(canRetract("GOTHER", "GAUTHOR")).toBe(false);
    expect(canRetract(null, "GAUTHOR")).toBe(false);
  });
});
