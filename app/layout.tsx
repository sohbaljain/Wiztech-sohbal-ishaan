import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { FinanceProvider } from "@/context/FinanceContext";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FinGuard — Intelligent Financial Fraud Detection",
  description: "AI-powered transaction risk analysis, smart alerts and a financial safety assistant.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: 'try{document.documentElement.dataset.theme=localStorage.getItem("finguard.theme")==="light"?"light":"dark"}catch(e){}' }} /></head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <FinanceProvider>{children}</FinanceProvider>
      </body>
    </html>
  );
}
