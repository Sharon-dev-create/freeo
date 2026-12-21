"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SupportPage } from "@/components/layout/support-page";
import { Identicon } from "@/components/ui/identicon";
import { useWallet } from "@/providers/wallet-provider";
import { getTimeline, profileForAddress } from "@/lib/stellar";
import type { ContractPost, ContractProfile } from "@/lib/stellar";
export default function Profile(){
 const wallet=useWallet(); const [profile,setProfile]=useState<ContractProfile|null>(null); const [posts,setPosts]=useState<ContractPost[]>([]); const [state,setState]=useState("loading");
 useEffect(()=>{if(!wallet.address){setState("empty");return;}profileForAddress(wallet.address).then(async value=>{if(!value){setState("empty");return;}setProfile(value);const page=await getTimeline();setPosts(page.posts.filter(post=>post.author===wallet.address&&!post.retracted));setState("ready")}).catch(()=>setState("error"))},[wallet.address]);
 return <SupportPage title="Your profile" eyebrow="Pseudonymous account">{state==="empty"&&<p className="mt-8 text-muted">Connect a registered wallet to view your profile.</p>}{state==="loading"&&<p className="mt-8 text-muted">Loading profile from Stellar Testnet…</p>}{state==="error"&&<p className="mt-8 text-muted">The profile could not be loaded.</p>}{state==="ready"&&profile&&<div className="mt-8 rounded-card border border-line bg-[var(--color-card)] p-6"><Identicon seed={profile.owner} label="Your identicon" size="lg"/><h2 className="mt-4 font-display text-2xl font-bold">@{profile.handle}</h2><p className="mt-2 text-muted">{profile.bio||"No bio shared."}</p><div className="mt-6 border-t border-line pt-5"><h3 className="font-display text-xl font-bold">Your posts</h3>{posts.map(post=><Link key={post.id.toString()} href={"/post/"+post.id.toString()} className="mt-4 block rounded-xl border border-line p-4">{post.body}</Link>)}</div></div>}</SupportPage>;
}
