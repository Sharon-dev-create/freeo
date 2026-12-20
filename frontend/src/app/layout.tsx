import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/providers/theme-provider";
import { WalletProvider } from "@/providers/wallet-provider";

export const metadata: Metadata = { title:"freeo — The Open Square", description:"Social without a center." };
export default function RootLayout({ children }: Readonly<{children:React.ReactNode}>) { return <html lang="en" suppressHydrationWarning><body><ThemeProvider><WalletProvider>{children}</WalletProvider></ThemeProvider></body></html>; }
