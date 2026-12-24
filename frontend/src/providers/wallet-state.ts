import type { ContractProfile } from "@/lib/stellar/types";
export type WalletStatus = "initializing" | "idle" | "connecting" | "wallet-unavailable" | "wallet-locked" | "not-authorized" | "network-unknown" | "connected" | "wrong-network" | "profile-error" | "error";
export function walletMutationReady(wallet: { address: string | null; status: WalletStatus; profile: ContractProfile | null; profileLoading: boolean }) { return Boolean(wallet.address && wallet.status === "connected" && wallet.profile && !wallet.profileLoading); }
export function classifyWalletNetwork(network: string | null | undefined, networkPassphrase: string | null | undefined, expectedNetwork: string, expectedPassphrase: string): Extract<WalletStatus, "connected" | "wrong-network" | "network-unknown"> {
  if (!network || !networkPassphrase) return "network-unknown";
  return network.trim().toLowerCase() === expectedNetwork.trim().toLowerCase() && networkPassphrase === expectedPassphrase ? "connected" : "wrong-network";
}
