"use client";

import React, { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

type StandardRole = "tenant" | "owner";
type ActiveRole = StandardRole | "admin";

const ADMIN_PIN_CODE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_PIN
    ? process.env.NEXT_PUBLIC_ADMIN_PIN.trim()
    : "") || "2026";

interface LangContextShape {
  lang?: unknown;
  setLang?: unknown;
  t?: unknown;
}

function getDictValue(t: unknown, key: string): string | undefined {
  if (!t || typeof t !== "object") return undefined;
  const record = t as Record<string, unknown>;
  const val = record[key];
  return typeof val === "string" ? val : undefined;
}

function NavbarInner() {
  const pathname = usePathname();
  const ctx = useLang() as unknown as LangContextShape;

  const currentLang = typeof ctx?.lang === "string" && ctx.lang ? ctx.lang : "en";
  const isHindi = currentLang === "hi";
  const dict = ctx?.t;

  const [role, setRole] = useState<string>("");
  const [mounted, setMounted] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [adminPinInput, setAdminPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");

  useEffect(() => {
    setMounted(true);
    try {
      const savedRole = window.localStorage.getItem("sahithikana_role");
      if (savedRole === "tenant" || savedRole === "owner" || savedRole === "admin") {
        setRole(savedRole);
      }
    } catch (error) {
      console.error("[Navbar] Failed to read role from localStorage:", error);
    }
  }, []);

  const persistRole = (nextRole: ActiveRole | "") => {
    setRole(nextRole);
    setPinError("");
    setAdminPinInput("");
    try {
      if (nextRole) {
        window.localStorage.setItem("sahithikana_role", nextRole);
      } else {
        window.localStorage.removeItem("sahithikana_role");
      }
      window.dispatchEvent(new Event("sahithikana-role-change"));
    } catch (error) {
      console.error("[Navbar] Failed to persist role in localStorage:", error);
    }
  };

  const handleSelectStandardRole = (selected: StandardRole) => {
    persistRole(selected);
    setModalOpen(false);
  };

  const handleUnlockAdmin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const enteredPin = adminPinInput.trim();
    if (!enteredPin) {
      setPinError(
        isHindi ? "कृपया Admin PIN दर्ज करें।" : "Please enter the Admin PIN."
      );
      return;
    }
    if (enteredPin !== ADMIN_PIN_CODE) {
      setPinError(
        isHindi
          ? "गलत Admin PIN। केवल अधिकृत एडमिन ही यह रोल सक्रिय कर सकता है।"
          : "Incorrect Admin PIN. Only authorized admin can activate this role."
      );
      return;
    }
    persistRole("admin");
    setModalOpen(false);
  };

  const handleExitRole = () => {
    persistRole("");
    setModalOpen(false);
  };

  const handleLanguageChange = (nextLang: string) => {
    if (typeof ctx?.setLang === "function") {
      (ctx.setLang as (code: string) => void)(nextLang);
    }
  };

  const tagline = getDictValue(dict, "tagline");
  const rolePrefix =
    getDictValue(dict, "navRoleLabel") || (isHindi ? "रोल" : "Role");
  const defaultRoleButtonText =
    getDictValue(dict, "navSwitchRole") ||
    getDictValue(dict, "loginJoin") ||
    (isHindi ? "लॉगिन / जुड़ें" : "Login / Join");
  const roleButtonText = role
    ? `${rolePrefix}: ${role.toUpperCase()}`
    : defaultRoleButtonText;
  const exitButtonText =
    getDictValue(dict, "navExit") || (isHindi ? "बाहर निकलें" : "Exit");

  const modalNode =
    mounted && modalOpen ? (
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 2147483647,
          overflowY: "auto",
          backgroundColor: "rgba(15, 23, 42, 0.72)",
          padding: "24px 12px",
        }}
      >
        <div
          style={{
            margin: "0 auto",
            width: "100%",
            maxWidth: "448px",
          }}
          className="rounded-2xl border-2 border-orange-300 bg-white p-5 sm:p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                SahiThikana Access
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                {isHindi ? "लॉगिन और रोल चुनें" : "Login & Select Role"}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {isHindi
                  ? "छात्र/किरायेदार या मकान मालिक आसानी से चुन सकते हैं। एडमिन के लिए PIN आवश्यक है।"
                  : "Tenants and owners can switch directly. Admin role requires a PIN."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="shrink-0 rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSelectStandardRole("tenant")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                role === "tenant"
                  ? "border-orange-500 bg-orange-50 text-orange-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <div className="text-sm font-bold">
                {isHindi ? "किरायेदार (Tenant)" : "Tenant"}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                {isHindi
                  ? "कमरे, टिफिन और वॉल्ट देखें"
                  : "Browse rooms, tiffin & vault"}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectStandardRole("owner")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                role === "owner"
                  ? "border-orange-500 bg-orange-50 text-orange-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <div className="text-sm font-bold">
                {isHindi ? "मकान मालिक (Owner)" : "Owner"}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                {isHindi
                  ? "कमरा या टिफिन लिस्ट करें"
                  : "List room or tiffin service"}
              </div>
            </button>
          </div>

          <form
            onSubmit={handleUnlockAdmin}
            className="mt-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5"
          >
            <label
              htmlFor="navbar-admin-pin"
              className="block text-xs font-bold text-orange-950"
            >
              {isHindi
                ? "एडमिन लॉगिन (Admin PIN / Key)"
                : "Admin Login (Admin PIN / Key)"}
            </label>
            <div className="mt-2 flex flex-col sm:flex-row gap-2">
              <input
                id="navbar-admin-pin"
                type="password"
                value={adminPinInput}
                onChange={(e) => {
                  setAdminPinInput(e.target.value);
                  if (pinError) setPinError("");
                }}
                placeholder={isHindi ? "Admin PIN दर्ज करें" : "Enter Admin PIN"}
                className="w-full rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
              >
                {isHindi ? "एडमिन खोलें" : "Unlock Admin"}
              </button>
            </div>
            {pinError && (
              <p className="mt-2 text-xs font-medium text-red-600">{pinError}</p>
            )}
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {role ? (
              <button
                type="button"
                onClick={handleExitRole}
                className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                {isHindi ? "वर्तमान रोल हटाएं (Exit)" : "Clear Current Role (Exit)"}
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                {isHindi ? "अभी कोई रोल लॉक नहीं है" : "No role currently active"}
              </span>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              {isHindi ? "बंद करें" : "Close"}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/" className="flex items-center">
            <BrandLogo subtitle={tagline} />
          </Link>

          <nav className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : Boolean(pathname?.startsWith(item.href));
              const label = isHindi ? item.hiFallback : item.fallback;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isActive
                      ? "rounded-md bg-orange-600 px-2.5 py-1 text-white"
                      : "rounded-md px-2.5 py-1 text-slate-700 hover:bg-orange-50 hover:text-orange-700"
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
            onChange={handleLanguageChange}
          />

          <button
            type="button"
            onClick={() => {
              setPinError("");
              setAdminPinInput("");
              setModalOpen(true);
            }}
            className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600 cursor-pointer"
          >
            {roleButtonText}
          </button>

          {role && (
            <button
              type="button"
              onClick={handleExitRole}
              className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-100 cursor-pointer"
            >
              {exitButtonText}
            </button>
          )}
        </div>
      </div>

      {mounted && modalNode ? createPortal(modalNode, document.body) : null}
    </>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-orange-200 bg-white/95 backdrop-blur">
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <span className="text-lg font-bold tracking-tight text-orange-600">
              SahiThikana
            </span>
          </div>
        }
      >
        <NavbarInner />
      </Suspense>
    </header>
  );
}