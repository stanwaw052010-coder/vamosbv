import "./globals.css";
import type { Metadata } from "next";
import { fontVars } from "./fonts";
import { LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "404 — Vamos", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVars}>
      <body className="flex min-h-dvh flex-col items-center justify-center bg-chalk px-6 text-center text-ink">
        <LogoMark className="h-16 w-auto" ink="#16291f" />
        <h1 className="t-heading mt-10 text-4xl">Out of bounds.</h1>
        <p className="mt-3 text-ink-soft">This page doesn’t exist.</p>
        <a href="/" className="mt-8 rounded-full bg-court-900 px-6 py-3 text-sm font-medium text-chalk">Vamos — home</a>
      </body>
    </html>
  );
}
