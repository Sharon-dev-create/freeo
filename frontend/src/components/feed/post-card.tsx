"use client";
import { useState } from "react";
import { MessageCircle,MoreHorizontal,Share2 } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { LikeControl } from "@/components/social/like-control";
import { RetractControl } from "@/components/social/retract-control";
import { useWallet } from "@/providers/wallet-provider";
type Post={id?:string;author?:string;name:string;handle:string;time:string;body:string;avatar?:string;accent?:boolean;retracted?:boolean};
export function PostCard({post,onRetracted}:{post:Post;onRetracted?:()=>void}){const wallet=useWallet();const [retracted,setRetracted]=useState(Boolean(post.retracted));const owned=Boolean(post.author&&wallet.address===post.author);const surface=post.accent?"bg-mint text-navy":"bg-[var(--color-card)]";return <article className={"rounded-card border border-line p-5 "+surface}><header className="flex items-center justify-between"><div className="flex items-center gap-3"><Avatar src={post.avatar} alt={post.name}/><div><h3 className="font-semibold">{post.name}</h3><p className="text-sm text-muted">{post.handle} · {post.time}</p></div></div>{owned&&post.id&&!retracted&&<RetractControl id={post.id} author={post.author!} onRetracted={()=>{setRetracted(true);onRetracted?.()}}/>}<button aria-label="Post options" className="rounded-full p-2 text-muted"><MoreHorizontal size={19}/></button></header><Link href={post.id?"/post/"+post.id:"#"} className="mt-4 block whitespace-pre-wrap break-words text-[15px] leading-6">{retracted?"This post was retracted.":post.body}</Link><footer className="mt-5 flex items-center gap-5 text-sm text-muted">{post.id&&!retracted&&<LikeControl id={post.id}/>}<Link href={post.id?"/post/"+post.id:"#"} aria-label="Reply to post"><MessageCircle size={17}/></Link><button aria-label="Share post"><Share2 size={17}/></button><span className="ml-auto font-mono text-[11px] opacity-70">On-chain record</span></footer></article>;}
