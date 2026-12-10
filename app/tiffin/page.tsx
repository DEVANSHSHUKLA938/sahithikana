"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  ShieldAlert,
  ShieldCheck,
  Search,
  Plus,
  CheckCircle2,
  X,
} from "lucide-react";

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
  isVerified?: boolean;
}

interface TiffinServiceItem {
  _id: string;
  kitchenName: string;
  city: string;
  locality?: string;
  monthlyPrice: number;
  trialAvailable?: boolean;
  hygieneNote?: string;
  ownerName?: string;
  ownerPhone?: string;
  isVerified?: boolean;
  createdAt?: string;
}

export default function TiffinPage() {
  const router = useRouter();

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [tiffins, setTiffins] = useState<TiffinServiceItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [cityQuery, setCityQuery] = useState("");
  const [statusBanner, setStatusBanner] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [kitchenName, setKitchenName] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [monthlyPrice, setMonthlyPrice] = useState("");
  const [hygieneNote, setHygieneNote] = useState("");
  const [trialAvailable, setTrialAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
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
        if (active) setCheckingAuth(false);
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function fetchTiffins(filterCity = "") {
    setLoadingList(true);
    setErrorBanner("");
    try {
      const params = new URLSearchParams();
      if (filterCity.trim()) {
        params.set("city", filterCity.trim());
      }
      const url = params.toString()
        ? `/api/tiffins?${params.toString()}`
        : "/api/tiffins";
      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setTiffins([]);
        setLoadingList(false);
        return;
      }
      const data = (await res.json()) as {
        tiffins?: TiffinServiceItem[];
        items?: TiffinServiceItem[];
      };
      const list = Array.isArray(data.tiffins)
        ? data.tiffins
        : Array.isArray(data.items)
        ? data.items
        : [];
      setTiffins(list);
    } catch {
      setTiffins([]);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    void fetchTiffins("");
  }, []);

  function handleOpenListTiffin() {
    setErrorBanner("");
    setStatusBanner("");

    if (!sessionUser || !sessionUser.phone) {
      router.push("/login?next=/tiffin&role=owner");
      return;
    }

    setShowCreateForm((prev) => !prev);
  }

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetchTiffins(cityQuery);
  }

  async function handleCreateTiffin(e: React.FormEvent) {
    e.preventDefault();
    setErrorBanner("");
    setStatusBanner("");

    if (!sessionUser || !sessionUser.phone) {
      router.push("/login?next=/tiffin&role=owner");
      return;
    }

    const cleanKitchen = kitchenName.trim();
    const cleanCity = city.trim();
    const cleanLocality = locality.trim();
    const cleanHygiene = hygieneNote.trim();
    const priceNum = Number(monthlyPrice);

    if (cleanKitchen.length < 2) {
      setErrorBanner("Please enter a valid kitchen or tiffin service name.");
      return;
    }
    if (cleanCity.length < 2) {
      setErrorBanner("Please enter the city name (e.g., Sonbhadra, Prayagraj, Varanasi).");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 300 || priceNum > 50000) {
      setErrorBanner("Please enter a valid monthly tiffin price between ₹300 and ₹50,000.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tiffins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          kitchenName: cleanKitchen,
          city: cleanCity,
          locality: cleanLocality,
          monthlyPrice: priceNum,
          hygieneNote: cleanHygiene,
          trialAvailable,
          ownerName: sessionUser.name || "Verified Member",
          ownerPhone: sessionUser.phone,
          isVerified: false,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        tiffin?: TiffinServiceItem;
      };

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setErrorBanner(
            data.error ||
              "Authentication required. Please sign in to list a tiffin service."
          );
        } else {
          setErrorBanner(
            data.error || "Could not submit tiffin listing. Please check details."
          );
        }
        setSubmitting(false);
        return;
      }

      setKitchenName("");
      setCity("");
      setLocality("");
      setMonthlyPrice("");
      setHygieneNote("");
      setTrialAvailable(true);
      setShowCreateForm(false);
      setStatusBanner(
        "Tiffin listing submitted with pending verification status. Verified kitchens are highlighted once reviewed."
      );
      await fetchTiffins(cityQuery);
    } catch {
      setErrorBanner("Network error while submitting tiffin listing.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-orange-600 to-amber-600 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 border border-white/25 px-3 py-1 rounded-full">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Hygiene Video Verified • 3-Day Trial
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Verified Home-Tiffin Services
            </h1>
            <p className="text-xs sm:text-sm text-orange-50/95">
              Watch live kitchen hygiene video first, book a 3-day trial before paying
              monthly, and connect directly with local home kitchens.
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenListTiffin}
              className="inline-flex items-center gap-2 rounded-2xl bg-white text-slate-900 hover:bg-orange-50 font-extrabold text-xs sm:text-sm px-4 py-3 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-orange-600" />
              + List Your Tiffin
            </button>
          </div>
        </div>
      </section>

      {!checkingAuth && (!sessionUser || !sessionUser.phone) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold">Account Required to List Tiffins:</span>{" "}
              Browsing is open, but listing a tiffin requires a signed-in account and
              goes through verification before being marked verified.
            </div>
          </div>
          <Link
            href="/login?next=/tiffin&role=owner"
            className="inline-flex items-center justify-center rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold px-3.5 py-2 shrink-0"
          >
            Sign In to List
          </Link>
        </div>
      )}

      {statusBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-emerald-950">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {errorBanner && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-semibold text-red-800">
          {errorBanner}
        </div>
      )}

      {showCreateForm && sessionUser && sessionUser.phone && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Submit Home-Tiffin Service for Verification
              </h2>
              <p className="text-xs text-slate-600">
                Submitting as{" "}
                <span className="font-bold">{sessionUser.name || "Member"}</span> (
                {sessionUser.phone}). New submissions start as{" "}
                <span className="font-bold text-amber-700">Pending Verification</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateTiffin} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kitchen / Tiffin Name *
              </label>
              <input
                type="text"
                required
                value={kitchenName}
                onChange={(e) => setKitchenName(e.target.value)}
                placeholder="e.g., Maa Annapurna Home Tiffin"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Sonbhadra, Prayagraj, Varanasi"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Locality / Area
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g., Robertsganj / Civil Lines"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Monthly Price (₹) *
              </label>
              <input
                type="number"
                min={300}
                max={50000}
                required
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                placeholder="2800"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Meal &amp; Hygiene Details
              </label>
              <input
                type="text"
                value={hygieneNote}
                onChange={(e) => setHygieneNote(e.target.value)}
                placeholder="Roti, dal, sabzi, rice • Freshly cooked • RO water"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={trialAvailable}
                  onChange={(e) => setTrialAvailable(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Offer 3-Day Trial Tiffin before monthly plan
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold px-5 py-2.5 cursor-pointer"
              >
                {submitting ? "Submitting..." : "Submit for Verification"}
              </button>
            </div>
          </form>
        </section>
      )}

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="Search Tiffin by City (e.g., Sonbhadra, Prayagraj, Varanasi)..."
            className="w-full border border-slate-300 focus:border-orange-600 focus:outline-none rounded-2xl pl-10 pr-4 py-3 text-sm bg-white text-slate-900"
          />
        </div>
        <button
          type="submit"
          className="rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 shrink-0 cursor-pointer"
        >
          Search Tiffin
        </button>
      </form>

      {loadingList ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading tiffin services...
        </div>
      ) : tiffins.length === 0 ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-10 sm:p-14 text-center space-y-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            No Home-Tiffin Services Listed Yet
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Click &apos;+ List Your Tiffin&apos; above to add local verified kitchens with
            a 3-second video.
          </p>
          <div>
            <button
              type="button"
              onClick={handleOpenListTiffin}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm px-5 py-3 cursor-pointer"
            >
              + List Your Tiffin
            </button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tiffins.map((item) => (
            <div
              key={item._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {item.kitchenName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {item.city}
                    {item.locality ? ` • ${item.locality}` : ""}
                  </p>
                </div>
                {item.isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold px-2.5 py-0.5">
                    Pending Review
                  </span>
                )}
              </div>

              <div className="text-sm font-extrabold text-orange-700">
                ₹{item.monthlyPrice} / month
                {item.trialAvailable ? (
                  <span className="ml-2 text-xs font-semibold text-slate-600">
                    • 3-Day Trial Available
                  </span>
                ) : null}
              </div>

              {item.hygieneNote && (
                <p className="text-xs text-slate-600">{item.hygieneNote}</p>
              )}
            </div>
          ))}
        </section>
      )}
    </main>
  );
}