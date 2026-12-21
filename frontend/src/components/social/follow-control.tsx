"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/providers/wallet-provider";
import { isFollowing, TransactionService, friendlyStellarError } from "@/lib/stellar";
export function FollowControl({ target }: { target: string }) {
  const wallet = useWallet(); const [following, setFollowing] = useState(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  useEffect(() => { let active = true; if (wallet.address && wallet.status === "connected" && wallet.address !== target) isFollowing(wallet.address, target).then(value => { if (active) setFollowing(value); }).catch(reason => { if (active) setMessage(friendlyStellarError(reason)); }); return () => { active = false; }; }, [wallet.address, wallet.status, target]);
  async function toggle() { if (busy) return; setBusy(true); try { if (!wallet.address || wallet.status !== "connected" || !wallet.profile) { setMessage(wallet.status === "wrong-network" ? "Switch Varial to Stellar Testnet." : "Connect a registered Varial wallet to manage following."); return; } if (wallet.address === target) { setMessage("You cannot follow your own profile."); return; } setMessage("Awaiting wallet confirmation…"); const result = await new TransactionService().execute({ method: following ? "unfollow" : "follow", args: [{ type: "address", value: wallet.address }, { type: "address", value: target }] }, wallet.address, () => {}); if (result.phase === "confirmed") { setFollowing(!following); setMessage(following ? "Unfollowed after confirmation." : "Following after confirmation."); } else setMessage(result.message ?? "Relationship change was not confirmed."); } catch (reason) { setMessage(friendlyStellarError(reason)); } finally { setBusy(false); } }
  return <div><Button disabled={busy || wallet.address === target || wallet.status !== "connected" || !wallet.profile} onClick={toggle}>{busy ? "Confirming…" : following ? "Following" : "Follow"}</Button>{message && <p role="status" className="mt-2 text-sm text-muted">{message}</p>}</div>;
}
