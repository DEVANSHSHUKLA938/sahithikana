"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

type VerifiedRole = "" | "tenant" | "owner" | "admin";

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
}

interface AuthSessionResponse {
  user?: SessionUser | null;
}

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

function normalizeRole(raw: unknown): VerifiedRole {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "tenant" || cleaned === "owner" || cleaned === "admin") {
    return cleaned;
  }
  return "";
}

function NavbarInner() {
  const pathname = usePathname();
  const router = useRouter();
  const ctx = useLang() as unknown as LangContextShape;

  const currentLang = typeof ctx?.lang === "string" && ctx.lang ? ctx.lang : "en";
  const isHindi = currentLang === "hi";
  const dict = ctx?.t;

  const [role, setRole] = useState<VerifiedRole>("");
  const [userName, setUserName] = useState<string>("");
  const [mounted, setMounted] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [signingOut, setSigningOut] = useState<boolean>(false);

  const syncSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as AuthSessionResponse;
      const verified = normalizeRole(data.user?.role);
      setRole(verified);
      setUserName(typeof data.user?.name === "string" ? data.user.name : "");
    } catch (error) {
      console.error("[Navbar] Failed to verify auth session:", error);
      setRole("");
      setUserName("");
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    void syncSession();

    const handleAuthChange = () => {
      void syncSession();
    };

    window.addEventListener("sahithikana-auth-change", handleAuthChange);
    return () => {
      window.removeEventListener("sahithikana-auth-change", handleAuthChange);
    };
  }, [syncSession]);

  const handleOpenLoginWithRole = (selectedRole: "tenant" | "owner") => {
    setModalOpen(false);
    router.push(`/login?role=${selectedRole}`);
  };

  const handleOpenAdmin = () => {
    setModalOpen(false);
    router.push("/admin");
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth", {
        method: "DELETE",
        credentials: "include",
      });
      setRole("");
      setUserName("");
      setModalOpen(false);
      window.dispatchEvent(new Event("sahithikana-auth-change"));
      router.refresh();
    } catch (error) {
      console.error("[Navbar] Failed to sign out:", error);
    } finally {
      setSigningOut(false);
    }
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
                {isHindi ? "सत्यापित लॉगिन और रोल" : "Verified Login & Account"}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {isHindi
                  ? "सुरक्षित सेशन के लिए लॉगिन पेज खोलें। रोल बदलाव सर्वर से सत्यापित होता है।"
                  : "Continue to verified sign-in. Role permissions are enforced by the server session."}
              </p>
              {userName && role && (
                <p className="mt-1.5 text-xs font-semibold text-teal-800">
                  {isHindi
                    ? `सक्रिय खाता: ${userName} (${role.toUpperCase()})`
                    : `Active session: ${userName} (${role.toUpperCase()})`}
                </p>
              )}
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
              onClick={() => handleOpenLoginWithRole("tenant")}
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
                  ? "लॉगिन करके कमरे, टिफिन और वॉल्ट देखें"
                  : "Sign in to browse rooms, tiffin & vault"}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleOpenLoginWithRole("owner")}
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
                  ? "सत्यापित ओनर लॉगिन और लिस्टिंग एक्सेस"
                  : "Sign in for owner account & listing access"}
              </div>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-orange-950">
                {isHindi ? "एडमिन पोर्टल (Admin Console)" : "Admin Console"}
              </div>
              <div className="text-[11px] text-slate-600">
                {isHindi
                  ? "एडमिन सत्यापन सर्वर-साइड से होता है।"
                  : "Admin access is verified server-side."}
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="shrink-0 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
            >
              {isHindi ? "एडमिन खोलें" : "Open Admin"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {role ? (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => {
                  void handleSignOut();
                }}
                className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                {signingOut
                  ? isHindi
                    ? "लॉगआउट हो रहा है..."
                    : "Signing out..."
                  : isHindi
                    ? "सेशन समाप्त करें (Exit)"
                    : "Sign Out Session (Exit)"}
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                {isHindi ? "पूरा लॉगिन पेज खोलें" : "Open full login page"}
              </Link>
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
              void syncSession();
              setModalOpen(true);
            }}
            className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600 cursor-pointer"
          >
            {roleButtonText}
          </button>

          {role && (
            <button
              type="button"
              disabled={signingOut}
              onClick={() => {
                void handleSignOut();
              }}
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