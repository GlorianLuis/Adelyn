import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: "Adelyn",
  description: "Turn your lessons into quizzes.",
  robots: { index: false, follow: false },
  icons: { icon: "/icons/adelyn.png", apple: "/icons/adelyn.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Sets the theme and text size before the first paint, so dark mode never flashes white.
const early = `try{var s=JSON.parse(localStorage.getItem("adelyn")).settings,d=document.documentElement.dataset;d.theme=s.dark?"dark":"light";d.font=s.font}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <body><script dangerouslySetInnerHTML={{ __html: early }} />{children}</body>
    </html>
  );
}
