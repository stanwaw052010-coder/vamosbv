import { Inter_Tight, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";

export const sans = Inter_Tight({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-inter-tight", display: "swap" });
export const serif = Cormorant_Garamond({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "500"], style: ["italic"], variable: "--font-cormorant", display: "swap" });
export const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });
export const fontVars = `${sans.variable} ${serif.variable} ${mono.variable}`;
