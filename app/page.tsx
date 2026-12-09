"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/components/LangContext";

interface PropertyItem {
  _id: string;
  title: string;
  city: string;
  locality: string;
  propertyType: string;
  rent: number;
  electricityRatePerUnit: number;
  coolerAcCharge: number;
  tiffinAvailable: boolean;
  tiffinMonthlyCost: number;
  priceTier?: "local" | "plus" | "select" | string;
  liveVideoUrl?: string;
  videoUrl?: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  featured?: boolean;
  boosted?: boolean;
  ownerName?: string;
}

type LangDict = Record<string, string | undefined>;

function readLabel(dict: unknown, key: string, fallback: string): string {
  if (!dict || typeof dict !== "object") return fallback;
  const val = (dict as LangDict)[key];
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

function isBoostedListing(item: PropertyItem): boolean {
  return Boolean(item.isFeatured || item.featured || item.boosted);
}

export default function HomePage() {
  const { t } = useLang();
  const [city, setCity] = useState("");
  const [tier, setTier] = useState("all");
  const [sortLow, setSortLow] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (city.trim()) params.set("city", city.trim());
      if (tier !== "all") params.set("priceTier", tier);
      if (sortLow) params.set("sort", "low_to_high");
      const res = await fetch("/api/properties?" + params.toString());
      const data = (await res.json()) as { properties?: PropertyItem[] };
      const list = Array.isArray(data.properties) ? data.properties : [];

      const filtered = featuredOnly
        ? list.filter((p) => isBoostedListing(p))
        : list;

      const sorted = sortLow
        ? [...filtered].sort((a, b) => Number(a.rent || 0) - Number(b.rent || 0))
        : [...filtered].sort((a, b) => {
            const boostDiff = Number(isBoostedListing(b)) - Number(isBoostedListing(a));
            if (boostDiff !== 0) return boostDiff;
            return Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified));
          });

      setProperties(sorted);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [city, tier, sortLow, featuredOnly]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const tierTabs = [
    {
      key: "all",
      label: readLabel(t, "tierAll", "All Budgets"),
      activeCls: "bg-teal-700 text-white border-teal-700",
    },
    {
      key: "local",
      label: readLabel(t, "tierLocal", "Local (Under ₹6,000)"),
      activeCls: "bg-sky-700 text-white border-sky-700",
    },
    {
      key: "plus",
      label: readLabel(t, "tierPlus", "Plus (₹6,000 – ₹12,000)"),
      activeCls: "bg-emerald-700 text-white border-emerald-700",
    },
    {
      key: "select",
      label: readLabel(t, "tierSelect", "Select (Above ₹12,000)"),
      activeCls: "bg-amber-600 text-white border-amber-600",
    },
  ];

  const badgeStyle: Record<string, string> = {
    local: "bg-sky-100 text-sky-900 border-sky-300",
    plus: "bg-emerald-100 text-emerald-900 border-emerald-300",
    select: "bg-amber-100 text-amber-900 border-amber-300",
  };

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      <section className="bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-amber-200 text-xs font-bold mb-4">
          <span>★</span>{" "}
          {readLabel(
            t,
            "heroBadge",
            "100% Live-Video Verified • Zero Brokerage • Direct Owner"
          )}
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug max-w-4xl">
          {readLabel(
            t,
            "heroTitle",
            "Verified Rooms for Every Budget — Direct Owners, Live Video Tour"
          )}
        </h1>
        <p className="text-sm sm:text-base text-teal-100 mt-3 max-w-3xl leading-relaxed">
          {readLabel(
            t,
            "heroSub",
            "No old or fake photos. Watch a 30-second live geotagged room video, calculate exact monthly bills, and book directly with verified owners."
          )}
        </p>

        <div className="mt-7 bg-white rounded-2xl p-4 sm:p-5 text-slate-900 shadow-lg">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadProperties();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {readLabel(t, "searchLabel", "Search by City or Locality")}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={readLabel(
                  t,
                  "searchPlaceholder",
                  "Enter City Name (e.g., Prayagraj, Sonbhadra, Varanasi, Delhi)..."
                )}
                className="w-full border-2 border-slate-300 focus:border-teal-600 rounded-xl px-4 py-3 text-sm text-slate-900 font-medium"
              />
            </div>
            <div className="sm:self-end">
              <button
                type="submit"
                className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white font-bold px-7 py-3.5 rounded-xl text-sm shadow-sm transition cursor-pointer"
              >
                {readLabel(t, "searchBtn", "Search Rooms")}
              </button>
            </div>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600 mr-1">
                {readLabel(t, "budgetLabel", "Budget Tier:")}
              </span>
              {tierTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTier(tab.key)}
                  className={
                    "px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 transition cursor-pointer " +
                    (tier === tab.key
                      ? tab.activeCls
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400")
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-900 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => setFeaturedOnly(e.target.checked)}
                  className="accent-amber-600"
                />
                Boosted / Featured Only
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-teal-900 bg-teal-50 px-3 py-2 rounded-xl border border-teal-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sortLow}
                  onChange={(e) => setSortLow(e.target.checked)}
                  className="accent-teal-700"
                />
                {readLabel(t, "sortLow", "Sort: Rent Low to High")}
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/check-agreement"
          className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 hover:border-emerald-500 rounded-2xl p-5 shadow-xs transition"
        >
          <h2 className="font-extrabold text-slate-900 text-base">
            {readLabel(t, "cardAiTitle", "AI Rent Agreement Checker →")}
          </h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
            {readLabel(
              t,
              "cardAiSub",
              "Upload any PDF or photo to detect unfair deposit deductions and hidden clauses in 10 seconds."
            )}
          </p>
        </Link>

        <Link
          href="/vault"
          className="bg-gradient-to-br from-sky-50 to-indigo-50 border-2 border-sky-200 hover:border-sky-500 rounded-2xl p-5 shadow-xs transition"
        >
          <h2 className="font-extrabold text-slate-900 text-base">
            {readLabel(t, "cardVaultTitle", "Move-In Saboot Vault →")}
          </h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
            {readLabel(
              t,
              "cardVaultSub",
              "Record and lock room condition video with an immutable server timestamp before shifting."
            )}
          </p>
        </Link>

        <Link
          href="/owner/list"
          className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 hover:border-orange-500 rounded-2xl p-5 shadow-xs transition"
        >
          <h2 className="font-extrabold text-slate-900 text-base">
            {readLabel(t, "cardOwnerTitle", "List Room with Live Video →")}
          </h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
            {readLabel(
              t,
              "cardOwnerSub",
              "Upload a 30-second live geotagged room video directly without brokerage or upload timeouts."
            )}
          </p>
        </Link>
      </section>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm font-semibold text-teal-800">
          {readLabel(t, "loadingRooms", "Loading verified rooms...")}
        </div>
      ) : properties.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-teal-200 rounded-3xl p-10 text-center space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {readLabel(t, "noRoomsTitle", "No live-video verified rooms found for this filter")}
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            {readLabel(
              t,
              "noRoomsSub",
              "List a verified room with a 30-second live video or reset your search filters."
            )}
          </p>
          <div className="pt-3">
            <Link
              href="/owner/list"
              className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl text-sm shadow-sm"
            >
              {readLabel(t, "listFirstRoom", "+ List Verified Room")}
            </Link>
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((item) => {
            const rentVal = Number(item.rent || 0);
            const elecRate = Number(item.electricityRatePerUnit || 8);
            const coolerVal = Number(item.coolerAcCharge || 0);
            const tiffinVal = item.tiffinAvailable ? Number(item.tiffinMonthlyCost || 0) : 0;
            const estAsli = rentVal + elecRate * 50 + coolerVal + tiffinVal;
            const tierKey = (item.priceTier || "local").toLowerCase();
            const videoSrc = item.liveVideoUrl || item.videoUrl || "";
            const boosted = isBoostedListing(item);

            return (
              <Link
                key={item._id}
                href={"/property/" + item._id}
                className={`bg-white border-2 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col ${
                  boosted
                    ? "border-amber-400 hover:border-amber-600"
                    : "border-slate-200 hover:border-teal-600"
                }`}
              >
                <div className="bg-slate-900 aspect-video relative">
                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                      Live video preview
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    <span
                      className={
                        "px-3 py-1 rounded-full text-xs font-extrabold uppercase border " +
                        (badgeStyle[tierKey] || badgeStyle.local)
                      }
                    >
                      {tierKey}
                    </span>
                    {boosted && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500 text-slate-950 border border-amber-300">
                        Boosted
                      </span>
                    )}
                    {item.isVerified && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white border border-emerald-400">
                        Verified Owner
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs text-teal-800 font-bold">
                      {item.locality ? `${item.locality}, ${item.city}` : item.city}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base mt-1 line-clamp-1">
                      {item.title}
                    </h3>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{rentVal.toLocaleString("en-IN")}/mo
                    </div>
                    <div className="text-sm font-extrabold text-emerald-950 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      ~₹{estAsli.toLocaleString("en-IN")}/mo
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      <section className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-teal-50 text-teal-900 border border-teal-200 px-3 py-1 rounded-full">
              SahiThikana Business Model
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
              Zero Tenant Brokerage • Transparent Owner Growth Plans
            </h2>
          </div>
          <Link
            href="/tiffin"
            className="text-xs sm:text-sm font-extrabold text-orange-700 hover:text-orange-800 underline"
          >
            Explore Verified Tiffins →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border-2 border-slate-200 p-5 bg-slate-50/60 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase text-slate-600">
                Starter Owner
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">Free</div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Standard room listing with live video walkthrough and direct student/family inquiries without broker middlemen.
              </p>
            </div>
            <Link
              href="/owner/list"
              className="inline-block text-center rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold py-2.5 px-4"
            >
              List Free Room
            </Link>
          </div>

          <div className="rounded-2xl border-2 border-amber-400 p-5 bg-amber-50/60 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase text-amber-800">
                Boosted & Verified
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                Priority Reach
              </div>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                Top placement in search results, `Verified Owner` & `Boosted` badges, and faster room occupancy during peak admission/semester rush.
              </p>
            </div>
            <Link
              href="/owner/list"
              className="inline-block text-center rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold py-2.5 px-4"
            >
              Start Room Listing
            </Link>
          </div>

          <div className="rounded-2xl border-2 border-teal-300 p-5 bg-teal-50/60 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase text-teal-800">
                Mess & Tiffin Partner
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                3-Day Trial + Monthly
              </div>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                Showcase kitchen hygiene video, offer 3-day paid trial meals, and convert monthly tiffin subscribers directly on WhatsApp.
              </p>
            </div>
            <Link
              href="/tiffin"
              className="inline-block text-center rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold py-2.5 px-4"
            >
              Manage Tiffin Listing
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}