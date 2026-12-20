import { Logo } from "./logo";
import { Navigation } from "./navigation";
import { ThemeSwitcher } from "./theme-switcher";
export function AppShell({children}:{children:React.ReactNode}){ return <div className="min-h-screen"><header className="sticky top-0 z-20 border-b border-line bg-[color:var(--color-surface)]/95 backdrop-blur-sm"><div className="mx-auto flex max-w-[1360px] items-center justify-between px-5 py-4 md:px-8"><Logo/><Navigation/><ThemeSwitcher/></div></header><main className="mx-auto max-w-[1360px] px-5 pb-28 pt-8 md:px-8 md:pb-12">{children}</main></div>; }
