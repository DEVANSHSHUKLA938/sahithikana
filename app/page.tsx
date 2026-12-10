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
  LogIn,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

type UserRole = "tenant" | "owner" | "tiffin";
type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: UserRole | string;
  preferredLang?: string;
  nonBrokerDeclared?: boolean;
  verificationStatus?: VerificationStatus | string;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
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

function normalizeRole(raw: string | null | undefined): UserRole {
  if (raw === "owner" || raw === "tiffin" || raw === "tenant") {
    return raw;
  }
  return "tenant";
}

function normalizeVerification(
  raw: string | null | undefined,
  role: UserRole
): VerificationStatus {
  if (
    raw === "verified" ||
    raw === "rejected_broker" ||
    raw === "pending_verification"
  ) {
    return raw;
  }
  return role === "tenant" ? "verified" : "pending_verification";
}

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
  const activeRole: UserRole = normalizeRole(sessionUser?.role);
  const verificationStatus: VerificationStatus = normalizeVerification(
    sessionUser?.verificationStatus,
    activeRole
  );

  if (!authChecked) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Checking session &amp; role access...
        </div>
      </main>
    );
  }

  // 1. Entry Flow for Unauthenticated / QR / Link Visitors: Clean Login / Signup First
  if (!isLoggedIn) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-14 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white p-6 sm:p-10 shadow-sm space-y-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/25 px-3.5 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              SahiThikana Zero-Brokerage Entry
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Sign In or Sign Up by Your Role
            </h1>
            <p className="text-xs sm:text-sm text-teal-50/90">
              Select whether you are entering as a Tenant, Property Owner, or Tiffin
              Service. Owners and Tiffin Services complete anti-broker verification
              before full listing access.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href="/login?role=tenant"
              className="rounded-2xl bg-white text-slate-900 hover:bg-teal-50 p-4 transition space-y-1.5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Tenant</span>
                <UserCheck className="w-4 h-4 text-teal-700" />
              </div>
              <p className="text-xs text-slate-600">
                Browse verified rooms, tiffins &amp; rent agreement protection.
              </p>
            </Link>

            <Link
              href="/login?role=owner"
              className="rounded-2xl bg-white text-slate-900 hover:bg-teal-50 p-4 transition space-y-1.5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Property Owner</span>
                <Building2 className="w-4 h-4 text-teal-700" />
              </div>
              <p className="text-xs text-slate-600">
                Anti-broker check &amp; verified direct room/property management.
              </p>
            </Link>

            <Link
              href="/login?role=tiffin"
              className="rounded-2xl bg-white text-slate-900 hover:bg-teal-50 p-4 transition space-y-1.5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Tiffin Service</span>
                <UtensilsCrossed className="w-4 h-4 text-orange-600" />
              </div>
              <p className="text-xs text-slate-600">
                Real kitchen verification &amp; tiffin service management.
              </p>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 transition"
            >
              <LogIn className="w-4 h-4" />
              Open Full Login / Signup Screen
            </Link>
            <Link
              href="/install"
              className="text-xs font-bold text-teal-100 hover:underline"
            >
              Install App on Phone →
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // 2. Property Owner Workspace (Strictly Role-Isolated: No Tiffin Provider or Tenant Clutter)
  if (activeRole === "owner") {
    const canListRooms = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/25 px-3 py-1 rounded-full">
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                Property Owner Workspace
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome, {sessionUser?.name || "Property Owner"}
              </h1>
              <p className="text-xs sm:text-sm text-teal-50/90">
                {sessionUser?.businessOrKitchenName
                  ? `Property: ${sessionUser.businessOrKitchenName}`
                  : "Direct Owner Account"}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=owner"
              className="inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 self-start"
            >
              Update Verification / Switch Role
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/50 border-emerald-300/40 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/60 border-red-300/40 text-red-100"
                : "bg-amber-950/50 border-amber-300/40 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase">
                  Verification Status: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? "Anti-broker check verified. You can add and manage rooms/properties."
                    : verificationStatus === "rejected_broker"
                    ? "Account flagged during anti-broker review. Full property publishing is restricted."
                    : "Your anti-broker & ownership details are pending verification review. Full room publishing unlocks once verified."}
                </p>
              </div>
            </div>

            {canListRooms ? (
              <Link
                href="/owner/list"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs px-4 py-2.5 shrink-0"
              >
                Add / Manage Rooms <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Publishing Locked Until Verified
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">
            Owner Verification Summary
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Anti-Broker Declaration</div>
              <div className="text-slate-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared ? "Declared Non-Broker" : "Not Declared"}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Proof Reference</div>
              <div className="text-slate-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || "Pending"}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Room Listing Access</div>
              <div className="text-slate-900 font-extrabold mt-1">
                {canListRooms ? "Unlocked (Verified)" : "Restricted (Pending)"}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 3. Tiffin Service Workspace (Strictly Role-Isolated: No Property Owner or Tenant Clutter)
  if (activeRole === "tiffin") {
    const canManageTiffin = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-orange-700 via-orange-600 to-amber-700 text-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/25 px-3 py-1 rounded-full">
                <UtensilsCrossed className="w-3.5 h-3.5 text-amber-200" />
                Tiffin Service Workspace
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome, {sessionUser?.name || "Tiffin Provider"}
              </h1>
              <p className="text-xs sm:text-sm text-orange-50/90">
                {sessionUser?.businessOrKitchenName
                  ? `Kitchen: ${sessionUser.businessOrKitchenName}`
                  : "Direct Kitchen Account"}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=tiffin"
              className="inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 self-start"
            >
              Update Kitchen Details / Switch Role
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/45 border-emerald-300/40 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/60 border-red-300/40 text-red-100"
                : "bg-slate-950/40 border-amber-200/40 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase">
                  Kitchen Verification Status: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? "Verified real kitchen provider. You can create and manage your tiffin listing."
                    : verificationStatus === "rejected_broker"
                    ? "Account flagged during anti-broker review. Tiffin publishing is restricted."
                    : "Your real-kitchen & anti-broker proof is pending verification review before full publishing."}
                </p>
              </div>
            </div>

            {canManageTiffin ? (
              <Link
                href="/tiffin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-900 hover:bg-orange-50 font-extrabold text-xs px-4 py-2.5 shrink-0"
              >
                Manage Tiffin Listing <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Listing Locked Until Verified
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">
            Tiffin Provider Verification Summary
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Anti-Broker Check</div>
              <div className="text-slate-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared ? "Declared Real Kitchen" : "Not Declared"}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Hygiene / Proof Ref</div>
              <div className="text-slate-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || "Pending"}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-semibold">Tiffin Console Access</div>
              <div className="text-slate-900 font-extrabold mt-1">
                {canManageTiffin ? "Unlocked (Verified)" : "Restricted (Pending)"}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 4. Tenant Workspace (Strictly Role-Isolated: Rooms Search, Tiffin Browse, Saboot Vault Only)
  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white p-6 sm:p-10 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/25 px-3.5 py-1 rounded-full">
              <UserCheck className="w-4 h-4 text-emerald-300" />
              Tenant Workspace • {sessionUser?.name || "Member"}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Verified Rooms &amp; Direct Zero-Brokerage Stays
            </h1>
            <p className="text-xs sm:text-sm text-teal-50/90">
              Search live-video verified rooms by city and budget tier, explore
              verified tiffins, and protect your deposit with Saboot Vault.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 self-start"
          >
            Switch Role / Account
          </Link>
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
                Search Rooms by City or Locality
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
                Try another city name or budget filter.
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
                    {prop.title || "Verified Tenant Room"}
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
            Inspect actual room condition and surroundings before visiting or paying
            any booking advance.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            Saboot Vault &amp; Agreement Check
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Store move-in evidence and check rental agreements for hidden or unfair
            clauses.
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
            Browse Verified Tiffins
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Explore verified home kitchens and 3-day trial options near your stay.
          </p>
          <Link
            href="/tiffin"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-700 hover:underline"
          >
            Browse Tiffins <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </main>
  );
}