"use client";
import { AppShell } from "@/components/layout/app-shell";
import { Composer } from "./composer";
import { useRouter } from "next/navigation";
export function ComposerPage(){const router=useRouter();return <AppShell><Composer open onClose={()=>router.push("/square")} onPublished={()=>{}}/></AppShell>;}
