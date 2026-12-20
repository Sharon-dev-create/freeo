"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
export function ThemeSwitcher(){ const {theme,setTheme}=useTheme(); const [mounted,setMounted]=useState(false); useEffect(()=>setMounted(true),[]); const active=(value:string)=>mounted&&theme===value?"bg-surface-low":""; return <div className="flex rounded-full border border-line bg-[var(--color-card)] p-1" aria-label="Theme"><button className={`rounded-full p-2 ${mounted&&theme==='light'?"bg-yellow":""}`} onClick={()=>setTheme('light')} aria-label="Light theme"><Sun size={16}/></button><button className={`rounded-full p-2 ${mounted&&theme==='dark'?"bg-brand text-white":""}`} onClick={()=>setTheme('dark')} aria-label="Dark theme"><Moon size={16}/></button><button className={`rounded-full p-2 ${active('system')}`} onClick={()=>setTheme('system')} aria-label="System theme"><Monitor size={16}/></button></div>; }
