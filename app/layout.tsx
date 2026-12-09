import type { Metadata, Viewport } from "next";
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
      <body className="bg-[#f4f7f9] text-slate-900 antialiased min-h-screen flex flex-col">
        <LangProvider>
          <PwaRegistrar />
          <Navbar />
          <div className="flex-1">{children}</div>
          <footer className="bg-white border-t border-slate-200 mt-12 py-6 px-4">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
              <div className="font-bold text-teal-900">
                SahiThikana • Zero Brokerage Verified Student & Family Housing
              </div>
              <div>
                Live Video Verified • True Expense Calculator • Move-In Saboot
                Vault • AI Contract Shield
              </div>
            </div>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}