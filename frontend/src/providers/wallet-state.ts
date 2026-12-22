import type { ContractProfile } from "@/lib/stellar/types";
export type WalletStatus = "initializing" | "idle" | "connecting" | "connected" | "wrong-network" | "profile-error" | "error";
export function walletMutationReady(wallet: { address: string | null; status: WalletStatus; profile: ContractProfile | null; profileLoading: boolean }) { return Boolean(wallet.address && wallet.status === "connected" && wallet.profile && !wallet.profileLoading); }
