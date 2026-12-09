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
  priceTier: "local" | "plus" | "select";
  liveVideoUrl: string;
}

export default function HomePage() {
  const { t } = useLang();
  const [city, setCity] = useState("");
  const [tier, setTier] = useState("all");
  const [sortLow, setSortLow] = useState(false);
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
      const data = await res.json();
      setProperties(Array.isArray(data.properties) ? data.properties : []);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [city, tier, sortLow]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const tierTabs = [
    { key: "all", label: t.tierAll, activeCls: "bg-teal-700 text-white border-teal-700" },
    { key: "local", label: t.tierLocal, activeCls: "bg-sky-700 text-white border-sky-700" },
    { key: "plus", label: t.tierPlus, activeCls: "bg-emerald-700 text-white border-emerald-700" },
    { key: "select", label: t.tierSelect, activeCls: "bg-amber-600 text-white border-amber-600" },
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
          <span>★</span> {t.heroBadge}
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug max-w-4xl">
          {t.heroTitle}
        </h1>
        <p className="text-sm sm:text-base text-teal-100 mt-3 max-w-3xl leading-relaxed">
          {t.heroSub}
        </p>

        <div className="mt-7 bg-white rounded-2xl p-4 sm:p-5 text-slate-900 shadow-lg">
          <form onSubmit={(e) => { e.preventDefault(); loadProperties(); }} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.searchLabel}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full border-2 border-slate-300 focus:border-teal-600 rounded-xl px-4 py-3 text-sm text-slate-900 font-medium"
              />
            </div>
            <div className="sm:self-end">
              <button
                type="submit"
                className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white font-bold px-7 py-3.5 rounded-xl text-sm shadow-sm transition"
              >
                {t.searchBtn}
              </button>
            </div>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600 mr-1">{t.budgetLabel}</span>
              {tierTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTier(tab.key)}
                  className={
                    "px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 transition " +
                    (tier === tab.key
                      ? tab.activeCls
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400")
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-teal-900 bg-teal-50 px-3 py-2 rounded-xl border border-teal-200 cursor-pointer">
              <input type="checkbox" checked={sortLow} onChange={(e) => setSortLow(e.target.checked)} className="accent-teal-700" />
              {t.sortLow}
            </label>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/check-agreement" className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 hover:border-emerald-500 rounded-2xl p-5 shadow-xs transition">
          <h2 className="font-extrabold text-slate-900 text-base">{t.cardAiTitle}</h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{t.cardAiSub}</p>
        </Link>

        <Link href="/vault" className="bg-gradient-to-br from-sky-50 to-indigo-50 border-2 border-sky-200 hover:border-sky-500 rounded-2xl p-5 shadow-xs transition">
          <h2 className="font-extrabold text-slate-900 text-base">{t.cardVaultTitle}</h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{t.cardVaultSub}</p>
        </Link>

        <Link href="/owner/list" className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 hover:border-orange-500 rounded-2xl p-5 shadow-xs transition">
          <h2 className="font-extrabold text-slate-900 text-base">{t.cardOwnerTitle}</h2>
          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{t.cardOwnerSub}</p>
        </Link>
      </section>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm font-semibold text-teal-800">
          {t.loadingRooms}
        </div>
      ) : properties.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-teal-200 rounded-3xl p-10 text-center space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">{t.noRoomsTitle}</h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">{t.noRoomsSub}</p>
          <div className="pt-3">
            <Link href="/owner/list" className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl text-sm shadow-sm">
              {t.listFirstRoom}
            </Link>
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((item) => {
            const estAsli = item.rent + item.electricityRatePerUnit * 50 + item.coolerAcCharge + (item.tiffinAvailable ? item.tiffinMonthlyCost : 0);
            return (
              <Link key={item._id} href={"/property/" + item._id} className="bg-white border-2 border-slate-200 hover:border-teal-600 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
                <div className="bg-slate-900 aspect-video relative">
                  <video src={item.liveVideoUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                  <span className={"absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-extrabold uppercase border " + (badgeStyle[item.priceTier] || badgeStyle.local)}>
                    {item.priceTier}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs text-teal-800 font-bold">{item.locality}, {item.city}</div>
                    <h3 className="font-extrabold text-slate-900 text-base mt-1 line-clamp-1">{item.title}</h3>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                    <div className="text-lg font-extrabold text-slate-900">₹{item.rent.toLocaleString("en-IN")}/mo</div>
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
    </main>
  );
}
