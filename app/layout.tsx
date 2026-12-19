import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { LangProvider } from "@/components/LangContext";
import Navbar from "@/components/Navbar";
import PwaRegistrar from "@/components/PwaRegistrar";

export const metadata: Metadata = {
  manifest: "/manifest.json",
  title:
    "SahiThikana — Zero Brokerage, Live-Video Verified Rooms & AI Rent Checker",
  description:
    "Mobile-first housing platform for students and families: live geotagged room videos, True Monthly Expense calculator, Move-In Saboot Vault, and AI Rent Agreement Analyzer.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SahiThikana",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="light">
      <body className="bg-slate-50 text-slate-900 antialiased min-h-screen flex flex-col selection:bg-teal-900 selection:text-white">
        <LangProvider>
          <PwaRegistrar />
          <Navbar />
          <div className="flex-1">{children}</div>
          <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-16">
            <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/10 border border-teal-400/20 px-3 py-1 text-[11px] font-bold text-teal-300">
                  0% BROKERAGE • DIRECT OWNERS
                </div>
                <div className="text-lg font-extrabold text-white tracking-tight">
                  SahiThikana
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                  Live geo-tagged room walkthroughs, verified direct owners,
                  homestyle tiffins, and tamper-evident Move-In Deposit Shield.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Explore Platform
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                  <Link href="/" className="text-slate-300 hover:text-white transition">
                    Find Verified Rooms
                  </Link>
                  <Link href="/owner/list" className="text-slate-300 hover:text-white transition">
                    List Property (Owner)
                  </Link>
                  <Link href="/tiffin" className="text-slate-300 hover:text-white transition">
                    Student Tiffin Services
                  </Link>
                  <Link href="/vault" className="text-slate-300 hover:text-white transition">
                    Move-In Deposit Shield
                  </Link>
                  <Link href="/calculator" className="text-slate-300 hover:text-white transition">
                    Monthly Expense Calc
                  </Link>
                  <Link href="/check-agreement" className="text-slate-300 hover:text-white transition">
                    AI Rent Agreement Check
                  </Link>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Anti-Broker Trust Stack
                </div>
                <ul className="space-y-1.5 text-xs text-slate-400">
                  <li>• In-App Live Geo-Camera + GPS Location Lock</li>
                  <li>• SHA-256 Duplicate Walkthrough Video Guard</li>
                  <li>• Server-Verified Direct Owner &amp; Kitchen Badges</li>
                </ul>
              </div>
            </div>

            <div className="border-t border-slate-800/80 py-4 px-4">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>© 2026 SahiThikana • Built for Students &amp; Families</span>
                <span>Live Video Verified • True Expense Calculator • Deposit Shield</span>
              </div>
            </div>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
