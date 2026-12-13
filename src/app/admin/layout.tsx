import type { Metadata, Viewport } from "next";
import "../globals.css";
import { fontVars } from "../fonts";

export const metadata: Metadata = {
  title: { default: "Vamos · Админка", template: "%s · Vamos Админка" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#1a3125" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={fontVars}>
      <body className="min-h-dvh bg-chalk font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
