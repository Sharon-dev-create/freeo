import type { Metadata } from "next";
import { Instrument_Sans, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/providers/theme-provider";

const display = Space_Grotesk({ subsets:["latin"], variable:"--font-space-grotesk", weight:["600","700"] });
const body = Instrument_Sans({ subsets:["latin"], variable:"--font-instrument-sans", weight:["400","600"] });
const mono = Space_Mono({ subsets:["latin"], variable:"--font-space-mono", weight:["400","700"] });
export const metadata: Metadata = { title:"freeo — The Open Square", description:"Social without a center." };
export default function RootLayout({ children }: Readonly<{children:React.ReactNode}>) { return <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}><body><ThemeProvider>{children}</ThemeProvider></body></html>; }
