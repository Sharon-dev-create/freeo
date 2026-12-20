import Link from "next/link";
import { AppShell } from "./app-shell";
export function SupportPage({title,eyebrow,children}:{title:string;eyebrow:string;children:React.ReactNode}){return <AppShell><div className="mx-auto max-w-4xl"><Link href="/" className="text-sm text-muted">← The Open Square</Link><p className="mt-8 font-mono text-xs uppercase tracking-widest text-brand">{eyebrow}</p><h1 className="mt-3 font-display text-4xl font-bold">{title}</h1>{children}</div></AppShell>;}
