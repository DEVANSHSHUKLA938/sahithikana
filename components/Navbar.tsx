"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/LangContext";
import { LanguageSwitcherBar } from "@/components/SahiThikanaControls";
import BrandLogo from "@/components/BrandLogo";

const NAV_ITEMS = [
  { href: "/", fallback: "Home", hiFallback: "होम" },
  { href: "/owner/list", fallback: "List Property", hiFallback: "रूम लिस्ट करें" },
  { href: "/tiffin", fallback: "Tiffin", hiFallback: "टिफिन" },
  { href: "/vault", fallback: "Saboot Vault", hiFallback: "सबूत वॉल्ट" },
  { href: "/admin", fallback: "Admin", hiFallback: "एडमिन" },
] as const;

const ROLES = ["tenant", "owner", "admin"] as const;
type ActiveRole = (typeof ROLES)[number];

function NavbarInner() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  const currentLang = String(lang || "en");
  const [role, setRole] = useState<string>("");

  useEffect(() => {
    try {
      const savedRole = window.localStorage.getItem("sahithikana_role");
      if (savedRole) setRole(savedRole);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleCycleRole = () => {
    const idx = ROLES.indexOf(role as ActiveRole);
    const nextRole = ROLES[(idx + 1) % ROLES.length];
    setRole(nextRole);
    try {
      window.localStorage.setItem("sahithikana_role", nextRole);
    } catch {
      // ignore storage errors
    }
  };

  const handleExitRole = () => {
    setRole("");
    try {
      window.localStorage.removeItem("sahithikana_role");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-5">
        <Link href="/" className="flex items-center">
          <BrandLogo subtitle={t?.tagline} />
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-sm font-medium">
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

      <div className="flex flex-wrap items-center gap-2">
        <LanguageSwitcherBar
          value={currentLang}
          onChange={(nextLang) => setLang(nextLang as any)}
        />

        <button
          type="button"
          onClick={handleCycleRole}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          {role ? `${t?.navSwitchRole || "Role"}: ${role.toUpperCase()}` : (t?.navSwitchRole || "Switch Role / Login")}
        </button>

        {role && (
          <button
            type="button"
            onClick={handleExitRole}
            className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-300 cursor-pointer"
          >
            {t?.navExit || "Exit"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <span className="text-lg font-bold tracking-tight text-slate-900">SahiThikana</span>
          </div>
        }
      >
        <NavbarInner />
      </Suspense>
    </header>
  );
}