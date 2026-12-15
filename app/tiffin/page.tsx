"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  ShieldCheck,
  Lock,
  AlertTriangle,
  PlusCircle,
  MapPin,
  CreditCard,
} from "lucide-react";
import PaymentCheckoutModal, {
  CheckoutPlanId,
} from "@/components/PaymentCheckoutModal";

type UserRole = "tenant" | "owner" | "tiffin";
type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface SessionUser {
  name?: string;
  phone?: string;
  role?: UserRole | string;
  verificationStatus?: VerificationStatus | string;
  businessOrKitchenName?: string;
  serviceArea?: string;
}

interface TiffinItem {
  id: string;
  kitchenName: string;
  ownerName: string;
  city: string;
  locality: string;
  mealType: string;
  monthlyPriceInr: number;
  trialPriceInr: number;
  isVerified: boolean;
}

export default function TiffinPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [tiffins, setTiffins] = useState<TiffinItem[]>([]);
  const [cityFilter, setCityFilter] = useState("");
  const [loadingList, setLoadingList] = useState(true);

  const [kitchenName, setKitchenName] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [mealType, setMealType] = useState("Homestyle Veg (Lunch + Dinner)");
  const [monthlyPriceInr, setMonthlyPriceInr] = useState("2499");
  const [trialPriceInr, setTrialPriceInr] = useState("299");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<{
    id: CheckoutPlanId;
    label: string;
    amount: number;
  }>({
    id: "tiffin_trial_3d",
    label: "3-Day Verified Home-Tiffin Trial",
    amount: 299,
  });

  async function loadTiffins(searchCity = "") {
    setLoadingList(true);
    try {
      const qs = searchCity.trim()
        ? `?city=${encodeURIComponent(searchCity.trim())}`
        : "";
      const res = await fetch(`/api/tiffins${qs}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as { tiffins?: TiffinItem[] };
      setTiffins(Array.isArray(data.tiffins) ? data.tiffins : []);
    } catch {
      setTiffins([]);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as { user?: SessionUser | null };
        if (active) {
          setUser(data.user && data.user.phone ? data.user : null);
          if (data.user?.businessOrKitchenName) {
            setKitchenName(data.user.businessOrKitchenName);
          }
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthReady(true);
      }

      await loadTiffins();
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setFeedback("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/tiffins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          kitchenName,
          city,
          locality,
          mealType,
          monthlyPriceInr: Number(monthlyPriceInr),
          trialPriceInr: Number(trialPriceInr),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        message?: string;
        tiffin?: TiffinItem;
      };

      if (!res.ok) {
        setErrorMsg(data.error || "Could not create tiffin listing.");
        setSubmitting(false);
        return;
      }

      setFeedback(
        data.message ||
          "Tiffin listing created with default unverified status."
      );
      setCity("");
      setLocality("");
      await loadTiffins(cityFilter);
    } catch {
      setErrorMsg("Network error while creating tiffin listing.");
    } finally {
      setSubmitting(false);
    }
  }

  function startTrialCheckout(item: TiffinItem) {
    if (!user?.phone) {
      setErrorMsg("Sign in as a Tenant first to book a tiffin trial.");
      return;
    }
    setCheckoutPlan({
      id: "tiffin_trial_3d",
      label: `3-Day Trial • ${item.kitchenName}`,
      amount: item.trialPriceInr || 299,
    });
    setCheckoutOpen(true);
  }

  const role = (user?.role as UserRole) || "tenant";
  const status = (user?.verificationStatus as VerificationStatus) || "pending_verification";
  const isVerifiedTiffin = Boolean(user?.phone && role === "tiffin" && status === "verified");

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-orange-950 to-amber-950 text-white p-6 sm:p-8 shadow-xl border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-amber-200">
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300" />
            Home &amp; Mess Tiffins • Anti-Broker Gated
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login?role=tiffin"
              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold px-3.5 py-2 transition"
            >
              {user?.phone ? "Account / Role" : "Sign In"}
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold px-3.5 py-2 transition"
            >
              Home
            </Link>
          </div>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
          Daily ghar ka khana with trial meals first.
        </h1>
        <p className="text-xs sm:text-sm text-stone-300 max-w-2xl">
          Tenants can start with a 3-day trial before committing to a monthly
          dabba. Tiffin providers must pass anti-broker and kitchen checks to
          publish.
        </p>
      </section>

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-900">
          {errorMsg}
        </div>
      )}

      {authReady && user?.phone && role === "tiffin" && !isVerifiedTiffin && (
        <section className="rounded-3xl border border-amber-300 bg-amber-50 p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
            {status === "rejected_broker" ? (
              <AlertTriangle className="w-4 h-4 text-red-700" />
            ) : (
              <Lock className="w-4 h-4 text-amber-800" />
            )}
            <span>
              Tiffin Console Locked ({status})
            </span>
          </div>
          <p className="text-xs text-amber-950/90 leading-relaxed">
            {status === "rejected_broker"
              ? "This account was flagged under anti-broker review and cannot post tiffin listings."
              : "Your kitchen profile is currently pending verification. Once verified, you can publish tiffin plans here."}
          </p>
          <Link
            href="/login?role=tiffin"
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold px-4 py-2"
          >
            Review Kitchen Details
          </Link>
        </section>
      )}

      {isVerifiedTiffin && (
        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-orange-700" />
              <h2 className="text-lg font-extrabold text-stone-900">
                Add Tiffin Plan (Verified Kitchen)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Partner
            </span>
          </div>

          <form onSubmit={handleCreateListing} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Kitchen Name *
                </label>
                <input
                  type="text"
                  required
                  value={kitchenName}
                  onChange={(e) => setKitchenName(e.target.value)}
                  placeholder="Ghar Ki Rasoi"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Prayagraj"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Locality / Area *
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Civil Lines"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Meal Plan *
                </label>
                <input
                  type="text"
                  required
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  3-Day Trial Price (₹)
                </label>
                <input
                  type="number"
                  value={trialPriceInr}
                  onChange={(e) => setTrialPriceInr(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Monthly Price (₹)
                </label>
                <input
                  type="number"
                  value={monthlyPriceInr}
                  onChange={(e) => setMonthlyPriceInr(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-extrabold text-sm px-6 py-2.5 cursor-pointer"
            >
              {submitting ? "Saving Plan..." : "Submit Tiffin Listing"}
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-stone-900">
            Active Tiffin Kitchens
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Filter by city or area..."
              className="border border-stone-300 rounded-xl px-3 py-1.5 text-xs bg-white text-stone-900"
            />
            <button
              type="button"
              onClick={() => void loadTiffins(cityFilter)}
              className="rounded-xl bg-stone-900 text-white text-xs font-bold px-3.5 py-1.5 cursor-pointer"
            >
              Filter
            </button>
          </div>
        </div>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500">
            Loading kitchens...
          </div>
        ) : tiffins.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-600">
            No kitchens found for this filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tiffins.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-stone-900">
                      {item.kitchenName}
                    </h3>
                    <p className="text-xs text-stone-600 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-orange-600" />
                      {item.locality}, {item.city}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Verified
                  </span>
                </div>

                <p className="text-xs text-stone-700 font-medium">
                  {item.mealType}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                  <div>
                    <span className="font-extrabold text-stone-900">
                      ₹{item.trialPriceInr}
                    </span>{" "}
                    <span className="text-stone-500">3-day trial</span>
                    <span className="mx-2 text-stone-300">|</span>
                    <span className="font-bold text-stone-800">
                      ₹{item.monthlyPriceInr}/mo
                    </span>
                  </div>

                  {role === "tenant" && (
                    <button
                      type="button"
                      onClick={() => startTrialCheckout(item)}
                      className="inline-flex items-center gap-1 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Book Trial
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <PaymentCheckoutModal
        isOpen={checkoutOpen}
        planId={checkoutPlan.id}
        planLabel={checkoutPlan.label}
        amountInr={checkoutPlan.amount}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(rec) =>
          setFeedback(
            `Trial booked for ${rec.planTitle} (Receipt: ${rec.receiptRef}).`
          )
        }
      />
    </main>
  );
}