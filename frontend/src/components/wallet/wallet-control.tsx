"use client";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/providers/wallet-provider";
export function WalletControl(){const wallet=useWallet();if(!wallet.available)return <Button variant="secondary" disabled>Freighter unavailable</Button>;if(wallet.status==="connected")return <div className="flex items-center gap-2"><span className="font-mono text-xs">{wallet.address?.slice(0,6)}…{wallet.address?.slice(-4)}</span><Button variant="secondary" onClick={wallet.disconnect}>Disconnect</Button></div>;return <div><Button onClick={wallet.connect}>Connect wallet</Button>{wallet.error&&<p role="alert" className="mt-2 text-xs text-red-600">{wallet.error}</p>}</div>}
