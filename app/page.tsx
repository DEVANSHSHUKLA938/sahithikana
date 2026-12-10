"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Video,
  ShieldCheck,
  UtensilsCrossed,
  FileCheck2,
  UserCheck,
  Building2,
  ArrowRight,
  Lock,
} from "lucide-react";

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
  preferredLang?: string;
}

interface PropertyItem {
  _id: string;
  title?: string;
  city?: string;
  locality?: string;
  rent?: number;
  isVerified?: boolean;
  isBoosted?: boolean;
}

type BudgetTier = "all" | "local" | "plus" | "select";

export default function HomePage() {
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [cityQuery, setCityQuery] = useState("");
  const [budgetTier, setBudgetTier] = useState<BudgetTier>("all");
  const [boostedOnly, setBoostedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"verified" | "rent_asc">("verified");

  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loadingProps, setLoadingProps] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as { user?: SessionUser | null };
        if (!active) return;
        if (data.user && data.user.phone) {
          setSessionUser(data.user);
        } else {
          setSessionUser(null);
        }
      } catch {
        if (active) setSessionUser(null);
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    void checkSession();

    const onAuthChange = () => {
      void checkSession();
    };
    window.addEventListener("sahithikana-auth-change", onAuthChange);
    return () => {
      active = false;
      window.removeEventListener("sahithikana-auth-change", onAuthChange);
    };
  }, []);

  async function runPropertySearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setLoadingProps(true);
    setHasSearched(true);

    try {
      const params = new URLSearchParams();
      if (cityQuery.trim()) params.set("city", cityQuery.trim());
      if (budgetTier !== "all") params.set("budget", budgetTier);
      if (boostedOnly) params.set("boosted", "true");
      params.set("sort", sortOrder);
      params.set("limit", "20");

      const res = await fetch(`/api/properties?${params.toString()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setProperties([]);
        setLoadingProps(false);
        return;
      }
      const data = (await res.json()) as {
        properties?: PropertyItem[];
        items?: PropertyItem[];
      };
      const rows = Array.isArray(data.properties)
        ? data.properties
        : Array.isArray(data.items)
        ? data.items
        : [];
      setProperties(rows);
    } catch {
      setProperties([]);
    } finally {
      setLoadingProps(false);
    }
  }

  const isLoggedIn = Boolean(sessionUser && sessionUser.phone);
  const currentRoleText =
    sessionUser?.role === "owner"
      ? "Property Owner"
      : sessionUser?.role === "tenant"
      ? "Student / Tenant"
      : "Visitor (Not Signed In)";

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white p-6 sm:p-10 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/25 px-3.5 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              100% Live-Video Verified • Zero Brokerage
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Verified Rooms for Every Budget — Direct Owners, Live Video Tour
            </h1>
            <p className="text-xs sm:text-sm text-teal-50/90">
              No old or fake photos. Watch a 30-second live geotagged room video,
              calculate exact monthly bills, and share directly with parents on
              WhatsApp.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-950/45 border border-white/15 p-4 sm:p-5 space-y-3 lg:w-80 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
                Access &amp; Role Status
              </span>
              <span
                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                  isLoggedIn
                    ? "bg-emerald-400/20 text-emerald-200 border border-emerald-300/40"
                    : "bg-amber-400/20 text-amber-200 border border-amber-300/40"
                }`}
              >
                {authChecked ? (isLoggedIn ? "Verified Session" : "Guest Access") : "Checking..."}
              </span>
            </div>

            <div className="text-sm font-extrabold text-white">
              {isLoggedIn
                ? `${sessionUser?.name || "Member"} (${currentRoleText})`
                : "Sign in to list rooms/tiffins or save your role"}
            </div>

            <p className="text-[11px] text-teal-100/85">
              Browsing rooms and tiffins is open. Listing properties or tiffins
              requires an account session and verification.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs px-3.5 py-2 transition"
              >
                {isLoggedIn ? "Switch Account / Role" : "Sign In / Choose Role"}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/install"
                className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs px-3 py-2 transition"
              >
                Install App
              </Link>
            </div>
          </div>
        </div>

        <form
          onSubmit={runPropertySearch}
          className="rounded-2xl bg-white text-slate-900 p-4 sm:p-5 shadow-md space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-9 relative">
              <label
                htmlFor="home-city-search"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Search by City or Locality
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="home-city-search"
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Enter City Name (e.g., Prayagraj, Sonbhadra, Varanasi, Delhi)..."
                  className="w-full border border-slate-300 focus:border-teal-700 focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="md:col-span-3 md:self-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-sm py-2.5 px-4 transition cursor-pointer"
              >
                Search Rooms
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-600">Budget Tier:</span>
              {(
                [
                  { id: "all", label: "All Budgets" },
                  { id: "local", label: "Local (Under ₹6,000)" },
                  { id: "plus", label: "Plus (₹6,000 – ₹12,000)" },
                  { id: "select", label: "Select (Above ₹12,000)" },
                ] as { id: BudgetTier; label: string }[]
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setBudgetTier(tier.id)}
                  className={`rounded-full px-3 py-1 font-bold transition cursor-pointer ${
                    budgetTier === tier.id
                      ? "bg-teal-800 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={boostedOnly}
                  onChange={(e) => setBoostedOnly(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Boosted / Featured Only
              </label>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === "verified" ? "rent_asc" : "verified"
                  )
                }
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 font-bold text-slate-700 cursor-pointer"
              >
                {sortOrder === "verified"
                  ? "Sort: Verified First"
                  : "Sort: Rent Low to High"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {hasSearched && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Search Results {cityQuery.trim() ? `for "${cityQuery.trim()}"` : ""}
            </h2>
            <span className="text-xs font-bold text-slate-500">
              {loadingProps ? "Searching..." : `${properties.length} rooms found`}
            </span>
          </div>

          {loadingProps ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading matching rooms...
            </div>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                No matching rooms found right now.
              </p>
              <p className="text-xs text-slate-600">
                Try another city name or list a verified room if you are an owner.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {properties.map((prop) => (
                <div
                  key={prop._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
                      {prop.isVerified ? "Verified Room" : "Listed Room"}
                    </span>
                    {typeof prop.rent === "number" && (
                      <span className="text-sm font-extrabold text-slate-900">
                        ₹{prop.rent}/mo
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {prop.title || "Verified Student / Family Room"}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {[prop.locality, prop.city].filter(Boolean).join(", ") ||
                      "Location details inside"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center">
            <Video className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            Live Geotagged Video Tours
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Inspect actual room condition, ventilation, and surroundings before
            visiting or paying any booking advance.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            Saboot Vault &amp; Rent Agreement Check
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Keep move-in proof and inspect rental agreements for hidden clauses
            or unfair deposit deductions.
          </p>
          <Link
            href="/vault"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-800 hover:underline"
          >
            Open Saboot Vault <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-700 flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            Verified Home-Tiffin Services
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Find home kitchens with hygiene checks and trial options near your
            college or workplace.
          </p>
          <Link
            href="/tiffin"
            className="inline-block text-center rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-extrabold px-4 py-2.5 transition"
          >
            Manage Tiffin Listing
          </Link>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
            {sessionUser?.role === "owner" ? (
              <Building2 className="w-4 h-4 text-teal-700" />
            ) : isLoggedIn ? (
              <UserCheck className="w-4 h-4 text-teal-700" />
            ) : (
              <Lock className="w-4 h-4 text-amber-700" />
            )}
            <span>Owner &amp; Role Access Gate</span>
          </div>
          <p className="text-xs text-slate-600">
            {isLoggedIn
              ? `Active session: ${sessionUser?.name || "User"} (${currentRoleText}).`
              : "Sign in as a Property Owner to list rooms, or as a Student / Tenant to manage your preferences."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={isLoggedIn ? "/owner/list" : "/login?next=/owner/list&role=owner"}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold px-4 py-2.5 transition"
          >
            List Property
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold px-4 py-2.5 transition"
          >
            {isLoggedIn ? "Switch Role" : "Login / Sign Up"}
          </Link>
        </div>
      </section>
    </main>
  );
}