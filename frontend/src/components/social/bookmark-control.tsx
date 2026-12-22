"use client";
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { useWallet } from "@/providers/wallet-provider";
import { loadPreferences,savePreferences } from "@/lib/preferences";
export function BookmarkControl({id,onChanged,className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"}:{id:bigint|string;onChanged?:(saved:boolean)=>void;className?:string}){const wallet=useWallet();const postId=typeof id==="string"?id:id.toString();const [saved,setSaved]=useState(()=>loadPreferences(wallet.address).bookmarks.includes(postId));function toggle(){const prefs=loadPreferences(wallet.address);const next=saved?prefs.bookmarks.filter(item=>item!==postId):[...prefs.bookmarks,postId];savePreferences({...prefs,bookmarks:next},wallet.address);setSaved(!saved);onChanged?.(!saved)}return <button className={`${className} ${saved?"text-brand":"text-muted"}`} onClick={toggle} aria-label={saved?"Remove bookmark":"Bookmark post"} aria-pressed={saved}><Bookmark size={18} strokeWidth={2} fill={saved?"currentColor":"none"}/></button>}
