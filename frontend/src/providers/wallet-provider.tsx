"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { profileForAddress, stellarConfig } from "@/lib/stellar";
import type { ContractProfile } from "@/lib/stellar";
export { walletMutationReady } from "./wallet-state";

import { classifyWalletNetwork } from "./wallet-state";
import type { WalletStatus } from "./wallet-state";
type WalletState = { available: boolean; address: string | null; network: string | null; status: WalletStatus; error: string | null; profile: ContractProfile | null; profileLoading: boolean; retryProfile: () => void; connect: () => Promise<void>; disconnect: () => void };
const WalletContext = createContext<WalletState | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [available, setAvailable] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [status, setStatus] = useState<WalletStatus>("initializing");
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ContractProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const accountRequest = useRef(0);

  const applyAccount = useCallback(async (nextAddress: string, nextNetwork: string | null | undefined, networkPassphrase?: string | null) => {
    const request = ++accountRequest.current;
    setAddress(nextAddress); setNetwork(nextNetwork ?? null); setProfile(null);
    if (process.env.NEXT_PUBLIC_FREEO_PAYMENT_DIAGNOSTICS === "true") console.info("[Freeo Wallet] network validation", { source: "provider", network: nextNetwork ?? null, networkPassphrase: networkPassphrase ?? null, expectedNetwork: stellarConfig.network, expectedPassphrase: stellarConfig.networkPassphrase });
    const networkStatus = classifyWalletNetwork(nextNetwork, networkPassphrase, stellarConfig.network, stellarConfig.networkPassphrase);
    if (networkStatus === "network-unknown") { setStatus(networkStatus); setError("Varial network information is unavailable. Retry the wallet connection."); return; }
    if (networkStatus === "wrong-network") { setStatus(networkStatus); setError("Varial is not connected to Stellar Testnet."); return; }
    setError(null); setProfileLoading(true);
    try { const nextProfile = await profileForAddress(nextAddress); if (request !== accountRequest.current) return; setProfile(nextProfile); setStatus("connected"); }
    catch (reason) { if (request === accountRequest.current) { setProfile(null); setStatus("profile-error"); setError(reason instanceof Error ? reason.message : "Profile lookup failed."); } }
    finally { if (request === accountRequest.current) setProfileLoading(false); }
  }, []);
  const retryProfile = useCallback(() => {
    if (address) void applyAccount(address, network, network === stellarConfig.network ? stellarConfig.networkPassphrase : undefined);
  }, [address, network, applyAccount]);

  useEffect(() => {
    let watcher: { stop: () => void; watch: (callback: (params: { address: string; network: string; networkPassphrase: string }) => unknown) => unknown } | undefined;
    let active = true;
    import("@stellar/varial-sdk").then(async api => {
      const connection = await api.isConnected();
      if (!active) return;
      setAvailable(connection.isConnected);
      if (!connection.isConnected) { setStatus("wallet-unavailable"); setError(null); return; }
      const allowed = await api.isAllowed();
      if (!active) return;
      if (allowed.error) { setStatus("wallet-locked"); setError(allowed.error.message); }
      if (!allowed.isAllowed) { setStatus("not-authorized"); setError(null); }
      const [wallet, details] = await Promise.all([api.getAddress(), api.getNetworkDetails()]);
      if (!active) return;
      if (!allowed.isAllowed) { /* requestAccess remains an explicit user action */ }
      else if (!wallet.error && !details.error) await applyAccount(wallet.address, details.network, details.networkPassphrase);
      else if (wallet.error || details.error) { setStatus("wallet-locked"); setError((wallet.error ?? details.error)?.message ?? "Unlock Varial and retry."); }
      watcher = new api.WatchWalletChanges(1500);
      watcher.watch(async ({ address: nextAddress, network: nextNetwork, networkPassphrase: nextPassphrase }) => {
        if (!active) return;
        if (!nextAddress) { setAddress(null); setNetwork(null); setProfile(null); setStatus("idle"); setError(null); return; }
        if (nextPassphrase) void applyAccount(nextAddress, nextNetwork, nextPassphrase);
        else { const details = await api.getNetworkDetails(); if (active && !details.error) void applyAccount(nextAddress, details.network, details.networkPassphrase); else if (active) { setStatus("network-unknown"); setError("Varial network information is unavailable. Retry the wallet connection."); } }
      });
    }).catch((reason) => { if (active) { setAvailable(false); setStatus("wallet-unavailable"); setError(reason instanceof Error ? reason.message : "Varial could not be reached."); } });
    return () => { active = false; watcher?.stop(); };
  }, [applyAccount]);

  const connect = useCallback(async () => {
    setStatus("connecting"); setError(null);
    try {
      const api = await import("@stellar/varial-sdk");
      const connection = await api.isConnected();
      if (!connection.isConnected) throw new Error("Varial is not installed or is unavailable in this browser.");
      setAvailable(true);
      const access = await api.requestAccess();
      if (access.error) throw new Error(access.error.message);
      const [wallet, details] = await Promise.all([api.getAddress(), api.getNetworkDetails()]);
      if (wallet.error) throw new Error(wallet.error.message);
      if (details.error) throw new Error(details.error.message);
      await applyAccount(wallet.address, details.network, details.networkPassphrase);
    } catch (reason) { setStatus("error"); setError(reason instanceof Error ? reason.message : "Wallet authorization was declined."); }
  }, [applyAccount]);

  const disconnect = useCallback(async () => {
    accountRequest.current += 1;
    try { const api = await import("@stellar/varial-sdk"); await api.disconnect(); } catch { /* local state still must clear */ }
    setAddress(null); setNetwork(null); setProfile(null); setProfileLoading(false); setStatus("idle"); setError(null);
  }, []);
  const value = useMemo(() => ({ available, address, network, status, error, profile, profileLoading, retryProfile, connect, disconnect }), [available, address, network, status, error, profile, profileLoading, retryProfile, connect, disconnect]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
export function useWallet() { const value = useContext(WalletContext); if (!value) throw new Error("useWallet must be used inside WalletProvider"); return value; }
