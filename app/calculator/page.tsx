"use client";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LangContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";

export default function StandaloneCalculatorPage() {
  const { t } = useLang();
  const [rent, setRent] = useState(4500);
  const [ratePerUnit, setRatePerUnit] = useState(8);
  const [units, setUnits] = useState(50);
  const [coolerAc, setCoolerAc] = useState(0);
  const [tiffin, setTiffin] = useState(2500);
  const [parentPhone, setParentPhone] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const qRent = Number(sp.get("rent"));
    const qRate = Number(sp.get("rate"));
    const qCooler = Number(sp.get("cooler"));
    const qTiffin = Number(sp.get("tiffin"));
    if (Number.isFinite(qRent) && qRent > 0) setRent(qRent);
    if (Number.isFinite(qRate) && qRate >= 0 && sp.has("rate")) setRatePerUnit(qRate);
    if (Number.isFinite(qCooler) && qCooler >= 0 && sp.has("cooler")) setCoolerAc(qCooler);
    if (Number.isFinite(qTiffin) && qTiffin >= 0 && sp.has("tiffin")) setTiffin(qTiffin);
  }, []);

  const electricityBill = units * ratePerUnit;
  const totalMonthly = rent + electricityBill + coolerAc + tiffin;

  const waMessage = [
    "*SahiThikana True Monthly Expense Estimate*",
    "Rent: Rs " + rent + "/mo",
    "Electricity: Rs " + electricityBill + "/mo",
    "Cooler/AC: Rs " + coolerAc + "/mo",
    "Tiffin: Rs " + tiffin + "/mo",
    "*Total Monthly Budget: Rs " + totalMonthly + "/mo*",
  ].join("\n");

  const inputCls = "w-full border-2 border-slate-300 focus:border-teal-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-bold bg-white";
  const labelCls = "block text-xs font-bold text-slate-800 mb-1.5";

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-teal-900 to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-amber-200">
          {t.calcBadge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">{t.calcTitle}</h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1.5">{t.calcSub}</p>
      </div>

      <section className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.calcRentLabel}</label>
            <input type="number" min={0} value={rent} onChange={(e) => setRent(Number(e.target.value) || 0)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.calcRateLabel}</label>
            <input type="number" min={0} value={ratePerUnit} onChange={(e) => setRatePerUnit(Number(e.target.value) || 0)} className={inputCls} />
          </div>
        </div>

        <div className="bg-teal-50/60 border-2 border-teal-200 rounded-2xl p-4">
          <div className="flex justify-between items-center text-xs font-extrabold text-teal-950">
            <span>{t.calcUnitsLabel}: {units}</span>
            <span>₹{electricityBill.toLocaleString("en-IN")}/mo</span>
          </div>
          <input type="range" min={0} max={300} step={5} value={units} onChange={(e) => setUnits(Number(e.target.value))} className="w-full mt-2.5 accent-teal-700" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.calcCoolerLabel}</label>
            <input type="number" min={0} value={coolerAc} onChange={(e) => setCoolerAc(Number(e.target.value) || 0)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.calcTiffinLabel}</label>
            <input type="number" min={0} value={tiffin} onChange={(e) => setTiffin(Number(e.target.value) || 0)} className={inputCls} />
          </div>
        </div>

        <div className="bg-gradient-to-r from-teal-900 to-emerald-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-teal-200">{t.calcTotalLabel}</div>
            <div className="text-3xl font-extrabold mt-0.5">₹{totalMonthly.toLocaleString("en-IN")}/mo</div>
          </div>
        </div>
      </section>

      <section className="bg-emerald-50 border-2 border-emerald-300 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex-1 w-full">
          <label className="block text-sm font-extrabold text-emerald-950">{t.calcParentLabel}</label>
          <input type="tel" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} placeholder="9876543210" className="mt-1.5 w-full sm:max-w-xs bg-white border-2 border-emerald-400 rounded-xl px-4 py-2 text-sm text-slate-900 font-medium" />
        </div>
        <a href={buildWhatsAppLink(parentPhone, waMessage)} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto text-center bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-6 py-3.5 rounded-xl text-sm shadow-xs">
          {t.calcShareBtn}
        </a>
      </section>
    </main>
  );
}
