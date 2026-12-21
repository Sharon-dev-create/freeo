"use client";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Composer } from "./composer";
export function ComposerPage(){return <AppShell><div className="mx-auto max-w-2xl"><Link href="/square" className="text-sm text-muted">← Back to The Open Square</Link><h1 className="mt-8 font-display text-3xl font-bold">New post</h1><p className="mt-2 text-muted">Publish a public, chronological record with your connected wallet.</p><Composer open onClose={()=>{}} onPublished={()=>{}}/></div></AppShell>;}
