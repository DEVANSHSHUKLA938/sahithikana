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
  Sparkles,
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
  const [sortOrder, setSortOrder] = useState<"verified" | "rent_asc">(
    "verified"
  );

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
        <div className="rounded-3xl border border-stone-200 bg-white/90 p-8 text-center text-sm font-medium text-stone-600 shadow-xs">
          Preparing your workspace...
        </div>
      </main>
    );
  }

  // 1. Guest Entry: Clean 3-Role Sign-In / Sign-Up Before Workspace
  if (!isLoggedIn) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-14 space-y-6">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-stone-50 p-6 sm:p-10 shadow-xl border border-white/10 space-y-7">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3.5 py-1.5 rounded-full text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              Direct Owner Rooms &amp; Real Kitchens • Zero Brokerage
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              Pick your role to enter SahiThikana.
            </h1>
            <p className="text-xs sm:text-base text-stone-300 leading-relaxed">
              Tenants get verified rooms, honest agreements, and home meals.
              Property Owners and Tiffin Kitchens go through anti-broker checks
              before going live.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Link
              href="/login?role=tenant"
              className="group rounded-2xl bg-white text-stone-900 hover:-translate-y-0.5 hover:shadow-lg p-4 sm:p-5 transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Tenant</span>
                <UserCheck className="w-4 h-4 text-teal-700" />
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Search rooms by city and budget, check agreements, and book
                home tiffins.
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-bold text-teal-800 pt-1">
                Continue as Tenant{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>

            <Link
              href="/login?role=owner"
              className="group rounded-2xl bg-white text-stone-900 hover:-translate-y-0.5 hover:shadow-lg p-4 sm:p-5 transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Property Owner</span>
                <Building2 className="w-4 h-4 text-teal-700" />
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                List your own rooms directly after ownership and anti-broker
                declaration.
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-bold text-teal-800 pt-1">
                Continue as Owner{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>

            <Link
              href="/login?role=tiffin"
              className="group rounded-2xl bg-white text-stone-900 hover:-translate-y-0.5 hover:shadow-lg p-4 sm:p-5 transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold">Tiffin Service</span>
                <UtensilsCrossed className="w-4 h-4 text-orange-600" />
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Run a real home or mess kitchen with 3-day trials and clear
                monthly plans.
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 pt-1">
                Continue as Tiffin{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/15">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 transition"
            >
              <LogIn className="w-4 h-4" />
              Sign In / Sign Up Screen
            </Link>
            <Link
              href="/install"
              className="text-xs font-bold text-emerald-200 hover:text-white underline underline-offset-4"
            >
              Add SahiThikana to Home Screen →
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // 2. Property Owner Workspace (Role-Isolated)
  if (activeRole === "owner") {
    const canListRooms = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-8 shadow-lg border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-emerald-200">
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                Owner Desk • Direct Property Management
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                Hey {sessionUser?.name || "Owner"}
              </h1>
              <p className="text-xs sm:text-sm text-stone-300">
                {sessionUser?.businessOrKitchenName
                  ? `Property: ${sessionUser.businessOrKitchenName}`
                  : "Direct Owner Account"}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=owner"
              className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start transition"
            >
              Edit Proof / Switch Role
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/60 border-emerald-400/35 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/65 border-red-400/35 text-red-100"
                : "bg-amber-950/55 border-amber-400/35 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase tracking-wide">
                  Verification: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? "Your owner profile is verified. You can add and update room listings."
                    : verificationStatus === "rejected_broker"
                    ? "This account was flagged during anti-broker review. Listing tools are disabled."
                    : "Anti-broker and ownership details are queued for check. Room publishing opens once verified."}
                </p>
              </div>
            </div>

            {canListRooms ? (
              <Link
                href="/owner/list"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs px-4 py-2.5 shrink-0 transition"
              >
                Manage Rooms <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Locked Until Verified
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-stone-900">
            Account &amp; Proof Snapshot
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Non-Broker Pledge
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared ? "Confirmed" : "Not Confirmed"}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Ownership / ID Ref
              </div>
              <div className="text-stone-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || "Not provided"}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Room Publishing
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {canListRooms ? "Active" : "Awaiting Verification"}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 3. Tiffin Service Workspace (Role-Isolated)
  if (activeRole === "tiffin") {
    const canManageTiffin = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-orange-950 to-amber-950 text-white p-6 sm:p-8 shadow-lg border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-amber-200">
                <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300" />
                Kitchen Desk • Direct Tiffin Service
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                Hey {sessionUser?.name || "Kitchen Partner"}
              </h1>
              <p className="text-xs sm:text-sm text-stone-300">
                {sessionUser?.businessOrKitchenName
                  ? `Kitchen: ${sessionUser.businessOrKitchenName}`
                  : "Direct Kitchen Account"}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=tiffin"
              className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start transition"
            >
              Edit Kitchen Proof / Switch Role
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/55 border-emerald-400/35 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/65 border-red-400/35 text-red-100"
                : "bg-amber-950/55 border-amber-400/35 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase tracking-wide">
                  Kitchen Status: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? "Kitchen verified. You can post and manage your tiffin plans."
                    : verificationStatus === "rejected_broker"
                    ? "Account flagged during anti-broker check. Tiffin posting is restricted."
                    : "Kitchen and hygiene proof is under review. Listing creation unlocks once verified."}
                </p>
              </div>
            </div>

            {canManageTiffin ? (
              <Link
                href="/tiffin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs px-4 py-2.5 shrink-0 transition"
              >
                Open Tiffin Console <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                Locked Until Verified
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-stone-900">
            Kitchen Verification Snapshot
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Real Kitchen Pledge
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared ? "Confirmed" : "Not Confirmed"}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Hygiene / FSSAI Ref
              </div>
              <div className="text-stone-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || "Not provided"}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                Tiffin Console
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {canManageTiffin ? "Active" : "Awaiting Verification"}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 4. Tenant Workspace (Role-Isolated)
  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-10 shadow-xl border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3.5 py-1.5 rounded-full text-emerald-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Tenant Space • {sessionUser?.name || "Member"}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              Rooms straight from owners, no middlemen.
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Filter rooms by city and monthly budget, check rental terms in
              Saboot Vault, and try verified home tiffins before committing.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start transition"
          >
            Switch Role / Profile
          </Link>
        </div>

        <form
          onSubmit={runPropertySearch}
          className="rounded-2xl bg-white text-stone-900 p-4 sm:p-5 shadow-lg space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-9 relative">
              <label
                htmlFor="home-city-search"
                className="block text-xs font-bold text-stone-700 mb-1"
              >
                City or Area
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="home-city-search"
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Try Prayagraj, Sonbhadra, Varanasi, or Lucknow..."
                  className="w-full border border-stone-300 focus:border-teal-700 focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="md:col-span-3 md:self-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-sm py-2.5 px-4 transition cursor-pointer"
              >
                Find Rooms
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-stone-600">Budget:</span>
              {(
                [
                  { id: "all", label: "All" },
                  { id: "local", label: "Under ₹6,000" },
                  { id: "plus", label: "₹6,000 – ₹12,000" },
                  { id: "select", label: "₹12,000+" },
                ] as { id: BudgetTier; label: string }[]
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setBudgetTier(tier.id)}
                  className={`rounded-full px-3 py-1 font-bold transition cursor-pointer ${
                    budgetTier === tier.id
                      ? "bg-teal-900 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={boostedOnly}
                  onChange={(e) => setBoostedOnly(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Spotlight only
              </label>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === "verified" ? "rent_asc" : "verified"
                  )
                }
                className="rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 font-bold text-stone-700 cursor-pointer"
              >
                {sortOrder === "verified"
                  ? "Verified first"
                  : "Rent: low to high"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {hasSearched && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
              Matching Rooms{" "}
              {cityQuery.trim() ? `in "${cityQuery.trim()}"` : ""}
            </h2>
            <span className="text-xs font-bold text-stone-500">
              {loadingProps ? "Searching..." : `${properties.length} found`}
            </span>
          </div>

          {loadingProps ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
              Checking available rooms...
            </div>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-bold text-stone-800">
                No rooms matched this filter yet.
              </p>
              <p className="text-xs text-stone-600">
                Try another city name or switch budget to All.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {properties.map((prop) => (
                <div
                  key={prop._id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 space-y-2 shadow-xs hover:border-teal-700/40 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-teal-900 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
                      {prop.isVerified ? "Verified Room" : "Listed Room"}
                    </span>
                    {typeof prop.rent === "number" && (
                      <span className="text-sm font-extrabold text-stone-900">
                        ₹{prop.rent}/mo
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-stone-900">
                    {prop.title || "Tenant Room"}
                  </h3>
                  <p className="text-xs text-stone-600">
                    {[prop.locality, prop.city].filter(Boolean).join(", ") ||
                      "Location shared on request"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-900 flex items-center justify-center">
            <Video className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-stone-900">
            Real Room Walkthroughs
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            See room size, ventilation, and street approach before traveling or
            paying any token.
          </p>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-stone-900">
            Saboot Vault &amp; Lease Check
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Keep move-in photos on record and flag one-sided clauses before you
            sign.
          </p>
          <Link
            href="/vault"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-900 hover:underline"
          >
            Open Saboot Vault <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-700 flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-stone-900">
            Ghar Ka Tiffin Nearby
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Pick local kitchens with 3-day trials so you taste the food before
            paying monthly.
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