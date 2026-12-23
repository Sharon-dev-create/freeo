"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Identicon } from "@/components/ui/identicon";
import { useWallet } from "@/providers/wallet-provider";
import { TransactionService, validatePost } from "@/lib/stellar";
import type { TransactionState } from "@/lib/stellar";

export function Composer({ open, onClose, onPublished, replyTo }: { open: boolean; onClose: () => void; onPublished: () => void; replyTo?: bigint }) {
  const wallet = useWallet();
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [tx, setTx] = useState<TransactionState | null>(null);
  const [busy, setBusy] = useState(false);
  const error = validatePost(text);
  const bytes = new TextEncoder().encode(text).length;
  const canPublish = wallet.status === "connected" && !wallet.profileLoading && Boolean(wallet.profile) && !error && !busy;
  async function publish() {
    if (wallet.status === "initializing") { setMessage("Restoring wallet connection…"); return; }
    if (wallet.status === "network-unknown") { setMessage("Varial network information is unavailable. Retry the wallet connection."); return; }
    if (wallet.status === "wrong-network") { setMessage("Switch Varial to Stellar Testnet before publishing."); return; }
    if (!wallet.address || wallet.status !== "connected") { setMessage("Connect Varial to Stellar Testnet before publishing."); return; }
    if (!wallet.profile) { setMessage("Register a Freeo profile before publishing."); return; }
    if (error) { setMessage(error); return; }
    setBusy(true); setMessage("Preparing publication…");
    try {
      const result = await new TransactionService().execute({ method: "publish", args: [{ type: "address", value: wallet.address }, { type: "string", value: text }, { type: replyTo === undefined ? "void" : "u64", value: replyTo === undefined ? null : replyTo }] }, wallet.address, setTx);
      if (result.phase !== "confirmed") { setMessage(result.message ?? "Publication was not confirmed."); return; }
      setMessage("Publication confirmed on Stellar."); setText(""); onPublished(); onClose();
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : "Publishing failed."); }
    finally { setBusy(false); }
  }
  const identityText = wallet.status === "initializing" ? "Restoring wallet…" : wallet.status === "network-unknown" ? "Network unknown" : wallet.profile ? "@" + wallet.profile.handle : wallet.address ? "Connected wallet" : "Connect Varial to publish";
  const profileMessage = wallet.status === "profile-error" ? <div className="mt-3 flex items-center justify-between gap-3 text-sm text-red-700"><span>Profile lookup failed; publishing is paused.</span><Button variant="secondary" onClick={wallet.retryProfile}>Retry profile lookup</Button></div> : wallet.status === "connected" && wallet.address && !wallet.profileLoading && !wallet.profile ? <p className="mt-3 text-sm text-muted">This wallet has no registered Freeo profile.</p> : null;
  return <Dialog open={open} onClose={onClose} title="New post"><div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">New post</h2><Button variant="icon" aria-label="Close composer" onClick={onClose}><X size={18}/></Button></div><div className="mt-6 flex gap-3"><Identicon seed={wallet.address || "yourhandle"} label="Your generated identicon"/><div><p className="font-semibold">Your pseudonymous account</p><p className="text-sm text-muted">{identityText}</p>{wallet.profile ? <p className="text-xs text-muted">Registered profile</p> : null}</div></div><textarea autoFocus value={text} onChange={e => setText(e.target.value)} aria-label="Write your post" placeholder="Share a thought in the Open Square…" className="mt-5 min-h-36 w-full resize-none rounded-xl border border-line bg-[var(--color-card)] p-4 outline-none focus:border-brand"/><div className="mt-2 flex justify-between font-mono text-xs text-muted"><span>{bytes} / 280 bytes</span><span>Public on-chain record</span></div>{error && text ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}{wallet.status === "wrong-network" ? <p role="alert" className="mt-3 text-sm text-red-700">Switch Varial to Stellar Testnet to publish.</p> : null}{profileMessage}{message ? <p role="status" className="mt-3 text-sm text-muted">{message}</p> : null}{tx ? <div className="mt-3 rounded-xl bg-navy p-3 text-sm text-white"><p className="font-semibold">{tx.phase.replaceAll("-", " ")}</p>{tx.hash ? <a className="underline" href={tx.explorerUrl} target="_blank" rel="noreferrer">View transaction</a> : null}</div> : null}<Button disabled={!canPublish} onClick={publish} className="mt-5 w-full">{busy ? "Publishing…" : "Publish to Square"}</Button></Dialog>;
}
