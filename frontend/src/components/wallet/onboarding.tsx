"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Identicon } from "@/components/ui/identicon";
import { Button } from "@/components/ui/button";
import { WalletControl } from "./wallet-control";
import { useWallet } from "@/providers/wallet-provider";
import { getProfile, profileForAddress, resolveHandle, TransactionService, validateBio, validateHandle } from "@/lib/stellar";
import type { TransactionState } from "@/lib/stellar";

type Availability = "idle" | "checking" | "available" | "taken" | "error";

export function Onboarding() {
  const router = useRouter();
  const wallet = useWallet();
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [message, setMessage] = useState("");
  const [availability, setAvailability] = useState<Availability>("idle");
  const [tx, setTx] = useState<TransactionState | null>(null);
  const [busy, setBusy] = useState(false);
  const [existingProfile, setExistingProfile] = useState<boolean | null>(null);
  const handleError = validateHandle(handle);
  const bioError = validateBio(bio);
  const networkReady = wallet.status === "connected";
  const valid = networkReady && existingProfile === false && !handleError && !bioError && availability === "available" && !busy;

  useEffect(() => {
    setAvailability("idle");
    setMessage(handleError ?? "");
    if (handleError || !handle) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      setAvailability("checking");
      try {
        const owner = await resolveHandle(handle);
        if (!current) return;
        setAvailability(owner === null ? "available" : "taken");
        setMessage(owner === null ? "Handle is available." : "That handle is already registered.");
      } catch {
        if (!current) return;
        setAvailability("error");
        setMessage("Could not check handle availability. Check your connection and try again.");
      }
    }, 500);
    return () => { current = false; window.clearTimeout(timer); };
  }, [handle, handleError]);

  useEffect(() => {
    if (!wallet.address || wallet.status !== "connected") { setExistingProfile(null); return; }
    let current = true;
    profileForAddress(wallet.address).then(profile => {
      if (!current) return;
      setExistingProfile(Boolean(profile));
      if (profile) setMessage("This wallet already has a profile. Returning to The Open Square…");
    }).catch(() => { if (current) setExistingProfile(null); });
    return () => { current = false; };
  }, [wallet.address, wallet.status]);

  useEffect(() => {
    if (existingProfile) router.push("/square");
  }, [existingProfile, router]);

  async function register() {
    if (!wallet.address) { setMessage("Connect Varial before creating a profile."); return; }
    if (!networkReady) { setMessage("Connect Varial to Stellar Testnet before creating a profile."); return; }
    if (handleError || bioError) { setMessage(handleError ?? bioError ?? "Check the form fields."); return; }
    setBusy(true);
    try {
      setMessage("Checking your existing profile…");
      if (await profileForAddress(wallet.address)) { setMessage("This wallet already has a profile. Returning to The Open Square."); router.push("/square"); return; }
      setAvailability("checking");
      if (await resolveHandle(handle)) { setAvailability("taken"); setMessage("That handle was claimed before submission."); return; }
      setAvailability("available");
      setMessage("Preparing registration…");
      const result = await new TransactionService().execute({ method: "register", args: [
        { type: "address", value: wallet.address }, { type: "string", value: handle }, { type: "string", value: bio },
      ] }, wallet.address, setTx);
      if (result.phase !== "confirmed") { setMessage(result.message ?? "Registration was not confirmed."); return; }
      setMessage("Profile confirmed on Stellar. Refreshing your profile…");
      if (!await getProfile(wallet.address)) { setMessage("Registration was confirmed, but profile refresh is temporarily unavailable. Do not resubmit; refresh shortly."); return; }
      router.push("/square");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Registration failed."); }
    finally { setBusy(false); }
  }

  const availabilityText = availability === "checking" ? "Checking handle availability…" : availability === "idle" ? "Enter a valid handle to check availability automatically." : message;
  return <AppShell><div className="mx-auto max-w-xl"><Link href="/square" className="text-sm text-muted">← Back to public Square</Link><p className="mt-8 font-mono text-xs uppercase tracking-widest text-brand">Wallet onboarding · Testnet</p><h1 className="mt-3 font-display text-4xl font-bold">Claim your pseudonymous identity</h1><p className="mt-3 text-muted">Only a unique handle is required. Your bio is optional, and no real-world identity is needed.</p><div className="mt-8 rounded-card border border-line bg-[var(--color-card)] p-6"><div className="flex items-center gap-4"><Identicon seed={handle || "yourhandle"} label="Generated identicon preview" size="lg"/><div><p className="font-semibold">Generated identicon</p><p className="text-sm text-muted">Distinctive by default. You choose what to disclose.</p></div></div><label className="mt-7 block text-sm font-semibold">Unique handle<input value={handle} onChange={e => setHandle(e.target.value.toLowerCase())} placeholder="your_handle" className="mt-2 w-full rounded-xl border border-line bg-[var(--color-surface)] px-4 py-3"/><span className="mt-2 block text-xs text-muted">3–24 characters; lowercase letters, numbers and underscores.</span></label><p className={`mt-2 text-sm ${availability === "available" ? "text-green-700" : availability === "taken" || availability === "error" ? "text-red-700" : "text-muted"}`} aria-live="polite">{availabilityText}</p><label className="mt-5 block text-sm font-semibold">Bio <span className="font-normal text-muted">(optional)</span><textarea value={bio} onChange={e => setBio(e.target.value.slice(0, 200))} placeholder="Tell the Square only what you choose to share." className="mt-2 min-h-24 w-full resize-none rounded-xl border border-line bg-[var(--color-surface)] px-4 py-3"/><span className="mt-2 block text-xs text-muted">{new TextEncoder().encode(bio).length} / 160 UTF-8 bytes</span>{bioError && <span className="mt-1 block text-xs text-red-700">{bioError}</span>}</label><div className="mt-6"><WalletControl/></div>{wallet.status !== "connected" && <p className="mt-3 text-sm text-muted">Connect Varial to Stellar Testnet to enable profile creation.</p>}{existingProfile === null && wallet.status === "connected" && <p className="mt-3 text-sm text-muted">Checking whether this wallet already has a profile…</p>}<Button disabled={!valid} onClick={register} className="mt-4 w-full">{busy ? "Registration in progress…" : "Create profile"}</Button>{tx && <div className="mt-4 rounded-xl bg-navy p-4 text-sm text-white"><p className="font-semibold">{tx.phase.replaceAll("-", " ")}</p>{tx.message && <p className="mt-1">{tx.message}</p>}{tx.hash && <a className="mt-2 block underline" href={tx.explorerUrl} target="_blank" rel="noreferrer">View transaction</a>}</div>}<p role="status" className="mt-4 text-sm text-muted">{message}</p><p className="mt-4 text-xs text-muted">Wallet accounts are public blockchain accounts: pseudonymous, not guaranteed anonymous. Never enter a seed phrase here.</p></div></div></AppShell>;
}
