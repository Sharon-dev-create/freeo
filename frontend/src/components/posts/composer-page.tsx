"use client";
import { AppShell } from "@/components/layout/app-shell";
import { Composer } from "./composer";
export function ComposerPage(){return <AppShell><Composer open onClose={()=>{}} onPublished={()=>{}}/></AppShell>;}
