"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcherBar, useSahiThikanaUi } from "@/components/SahiThikanaControls";

const NAV_ITEMS = [
  { href: "/", fallback: "Home", hiFallback: "होम" },
  { href: "/owner/list", fallback: "List Property", hiFallback: "रूम लिस्ट करें" },
  { href: "/tiffin", fallback: "Tiffin", hiFallback: "टिफिन" },
  { href: "/vault", fallback: "Saboot Vault", hiFallback: "सबूत वॉल्ट" },
  { href: "/admin", fallback: "Admin", hiFallback: "एडमिन" },
] as const;

function NavbarInner() {
  const pathname = usePathname();
  const ui = useSahiThikanaUi() as {
    lang?: string;
    setLang?: (nextLang: string) => void;
  };
  const currentLang = String(ui.lang || "en");

  const handleLangChange = (nextLang: string) => {
    if (typeof ui.setLang === "function") {
      ui.setLang(nextLang);
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
          SahiThikana
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            const label = currentLang === "hi" ? item.hiFallback : item.fallback;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  isActive
                    ? "rounded-md bg-slate-900 px-2.5 py-1 text-white"
                    : "rounded-md px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                }
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      <LanguageSwitcherBar value={currentLang} onChange={handleLangChange} />
    </div>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <span className="text-lg font-bold tracking-tight text-slate-900">SahiThikana</span>
          </div>
        }
      >
        <NavbarInner />
      </Suspense>
    </header>
  );
}
