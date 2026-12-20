"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
export function ThemeSwitcher(){ const {theme,setTheme}=useTheme(); return <div className="flex rounded-full border border-line bg-[var(--color-card)] p-1" aria-label="Theme"><button className={`rounded-full p-2 ${theme==='light'?'bg-yellow':''}`} onClick={()=>setTheme('light')} aria-label="Light theme"><Sun size={16}/></button><button className={`rounded-full p-2 ${theme==='dark'?'bg-brand text-white':''}`} onClick={()=>setTheme('dark')} aria-label="Dark theme"><Moon size={16}/></button><button className={`rounded-full p-2 ${theme==='system'?'bg-surface-low':''}`} onClick={()=>setTheme('system')} aria-label="System theme"><Monitor size={16}/></button></div>; }
