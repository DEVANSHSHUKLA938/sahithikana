"use client";
import { validateVideoFile } from "@/lib/videoValidation";
import { useEffect, useState } from "react";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";

interface TiffinItem {
  _id: string;
  providerName: string;
  providerPhone: string;
  kitchenName: string;
  city: string;
  locality: string;
  foodType: "pure_veg" | "veg_nonveg";
  trialPrice3Days: number;
  monthlyPrice: number;
  menuSample: string;
  liveVideoUrl: string;
}

export default function TiffinPage() {
  const { t } = useLang();
  const [tiffins, setTiffins] = useState<TiffinItem[]>([]);
  const [cityFilter, setCityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [providerName, setProviderName] = useState("");
  const [providerPhone, setProviderPhone] = useState("");
  const [kitchenName, setKitchenName] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [foodType, setFoodType] = useState<"pure_veg" | "veg_nonveg">("pure_veg");
  const [trialPrice3Days, setTrialPrice3Days] = useState("150");
  const [monthlyPrice, setMonthlyPrice] = useState("2500");
  const [menuSample, setMenuSample] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadTiffins(searchCity = "") {
    setLoading(true);
    try {
      const url = searchCity.trim() ? "/api/tiffin?city=" + encodeURIComponent(searchCity.trim()) : "/api/tiffin";
      const res = await fetch(url);
      const data = await res.json();
      setTiffins(Array.isArray(data.tiffins) ? data.tiffins : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTiffins();
  }, []);

  async function handlePublishTiffin(e: React.FormEvent) {
    e.preventDefault();
    const vCheck = validateVideoFile(videoFile); if (!vCheck.ok) { setStatus(vCheck.error || "Invalid video"); return; }
    setSaving(true);
    try {
      setStatus("1/3...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "sahithikana_tiffins" }),
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "Sign failed");

      setStatus("2/3...");
      const fd = new FormData();
      fd.append("file", videoFile as File);
      fd.append("api_key", signData.apiKey);
      fd.append("timestamp", String(signData.timestamp));
      fd.append("signature", signData.signature);
      fd.append("folder", signData.folder);

      const upRes = await fetch("https://api.cloudinary.com/v1_1/" + signData.cloudName + "/video/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.secure_url) throw new Error("Upload failed");

      setStatus("3/3...");
      const saveRes = await fetch("/api/tiffin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerName, providerPhone, kitchenName, city, locality, foodType,
          trialPrice3Days: Number(trialPrice3Days || 150),
          monthlyPrice: Number(monthlyPrice),
          menuSample: menuSample || "4 Roti, Dal, Sabzi, Rice, Salad",
          liveVideoUrl: upData.secure_url,
        }),
      });
      if (!saveRes.ok) throw new Error("Failed to save tiffin");

      setStatus("✓");
      setShowForm(false);
      loadTiffins(cityFilter);
    } catch (err: unknown) {
      setStatus("Error: " + (err instanceof Error ? err.message : "Failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <section className="bg-gradient-to-r from-amber-700 via-orange-600 to-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-amber-100">
            {t.tiffinBadge}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">{t.tiffinTitle}</h1>
          <p className="text-xs sm:text-sm text-amber-50 mt-1.5">{t.tiffinSub}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-white text-slate-900 hover:bg-amber-50 font-extrabold px-5 py-3 rounded-xl text-sm shadow-sm">
          {showForm ? t.tiffinCloseBtn : t.tiffinAddBtn}
        </button>
      </section>

      {showForm && (
        <form onSubmit={handlePublishTiffin} className="bg-white border-2 border-orange-300 rounded-3xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">{t.tiffinFormTitle}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput required label={t.tiffinProviderLabel} voicePrompt={t.tiffinProviderVoice} value={providerName} onChangeValue={setProviderName} />
            <VoiceInput required type="tel" label={t.tiffinPhoneLabel} voicePrompt={t.tiffinPhoneVoice} value={providerPhone} onChangeValue={setProviderPhone} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VoiceInput required label={t.tiffinKitchenLabel} voicePrompt={t.tiffinKitchenVoice} value={kitchenName} onChangeValue={setKitchenName} />
            <VoiceInput required label={t.cityLabel} voicePrompt={t.cityVoice} value={city} onChangeValue={setCity} />
            <VoiceInput required label={t.localityLabel} voicePrompt={t.localityVoice} value={locality} onChangeValue={setLocality} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">{t.tiffinFoodTypeLabel}</label>
              <select value={foodType} onChange={(e) => setFoodType(e.target.value as "pure_veg" | "veg_nonveg")} className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-bold bg-white">
                <option value="pure_veg">{t.tiffinPureVeg}</option>
                <option value="veg_nonveg">{t.tiffinBothVegNonVeg}</option>
              </select>
            </div>
            <VoiceInput required type="number" label={t.tiffinTrialLabel} voicePrompt={t.tiffinTrialVoice} value={trialPrice3Days} onChangeValue={setTrialPrice3Days} />
            <VoiceInput required type="number" label={t.tiffinMonthlyLabel} voicePrompt={t.tiffinMonthlyVoice} value={monthlyPrice} onChangeValue={setMonthlyPrice} />
          </div>

          <VoiceInput required label={t.tiffinMenuLabel} voicePrompt={t.tiffinMenuVoice} value={menuSample} onChangeValue={setMenuSample} />

          <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-2xl p-4">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">{t.tiffinVideoLabel}</label>
            <input required type="file" accept="video/*" capture="environment" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-600 file:text-white cursor-pointer" />
          </div>

          {status && <div className="text-sm font-bold text-teal-950 bg-teal-50 border border-teal-300 rounded-xl p-3">{status}</div>}

          <button type="submit" disabled={saving} className="w-full bg-teal-700 hover:bg-teal-800 text-white font-extrabold py-3.5 rounded-xl text-sm">
            {saving ? "..." : t.tiffinPublishBtn}
          </button>
        </form>
      )}

      <form onSubmit={(e) => { e.preventDefault(); loadTiffins(cityFilter); }} className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder={t.tiffinSearchPh} className="flex-1 border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-medium" />
        <button type="submit" className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-6 py-2.5 rounded-xl text-sm">{t.tiffinSearchBtn}</button>
      </form>

      {loading ? (
        <div className="text-center py-10 text-sm font-semibold text-teal-800">...</div>
      ) : tiffins.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-amber-300 rounded-3xl p-10 text-center space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">{t.tiffinEmptyTitle}</h2>
          <p className="text-sm text-slate-600">{t.tiffinEmptySub}</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiffins.map((tf) => {
            const trialWa = buildWhatsAppLink(
              tf.providerPhone,
              "Namaste " + tf.providerName + ", I saw '" + tf.kitchenName + "' on SahiThikana and want to book a 3-Day Tiffin Trial (Rs " + tf.trialPrice3Days + ") in " + tf.locality + "."
            );
            return (
              <div key={tf._id} className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col">
                <div className="bg-slate-950 aspect-video relative">
                  <video src={tf.liveVideoUrl} controls playsInline preload="metadata" className="w-full h-full object-cover" />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs font-bold text-teal-800">{tf.locality}, {tf.city}</div>
                    <h3 className="font-extrabold text-slate-900 text-base mt-0.5">{tf.kitchenName}</h3>
                    <p className="text-xs text-slate-600 mt-1">{tf.menuSample}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-extrabold text-orange-700">₹{tf.trialPrice3Days} (3 Days)</span>
                      <span className="font-extrabold text-slate-900">₹{tf.monthlyPrice}/mo</span>
                    </div>
                    <a href={trialWa} target="_blank" rel="noopener noreferrer" className="block w-full text-center bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 rounded-xl text-xs">
                      {t.tiffinBookTrialBtn}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
