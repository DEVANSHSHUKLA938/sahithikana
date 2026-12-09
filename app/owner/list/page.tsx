"use client";
import { validateVideoFile } from "@/lib/videoValidation";
import { useRouter } from "next/navigation";
import { useState } from "react";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";

export default function OwnerListPage() {
  const router = useRouter();
  const { t } = useLang();
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [propertyType, setPropertyType] = useState("single_room");
  const [rent, setRent] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [electricityRatePerUnit, setElectricityRatePerUnit] = useState("8");
  const [coolerAcCharge, setCoolerAcCharge] = useState("0");
  const [tiffinAvailable, setTiffinAvailable] = useState(false);
  const [tiffinMonthlyCost, setTiffinMonthlyCost] = useState("2500");
  const [amenitiesText, setAmenitiesText] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [geoLocation, setGeoLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function captureGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setGeoLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vCheck = validateVideoFile(videoFile); if (!vCheck.ok) { setStatus(vCheck.error || "Invalid video"); return; }
    setSubmitting(true);
    try {
      setStatus("1/3...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "sahithikana_rooms" }),
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "Sign failed");

      setStatus("2/3...");
      const cloudFd = new FormData();
      cloudFd.append("file", videoFile as File);
      cloudFd.append("api_key", signData.apiKey);
      cloudFd.append("timestamp", String(signData.timestamp));
      cloudFd.append("signature", signData.signature);
      cloudFd.append("folder", signData.folder);

      const uploadRes = await fetch("https://api.cloudinary.com/v1_1/" + signData.cloudName + "/video/upload", { method: "POST", body: cloudFd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.secure_url) throw new Error("Upload failed");

      setStatus("3/3...");
      const createRes = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName, ownerPhone, title, description, city, locality, propertyType,
          rent: Number(rent),
          securityDeposit: Number(securityDeposit || 0),
          electricityRatePerUnit: Number(electricityRatePerUnit || 8),
          coolerAcCharge: Number(coolerAcCharge || 0),
          tiffinAvailable,
          tiffinMonthlyCost: Number(tiffinMonthlyCost || 0),
          liveVideoUrl: uploadData.secure_url,
          liveVideoPublicId: uploadData.public_id,
          geoLocation: geoLocation ? { ...geoLocation, capturedAt: new Date() } : undefined,
          amenities: amenitiesText.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error || "Failed to save room");
      router.push("/property/" + createData.property._id);
    } catch (err: unknown) {
      setStatus("Error: " + (err instanceof Error ? err.message : "Failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6">
      <div className="bg-gradient-to-r from-teal-800 to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-md mb-6">
        <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-amber-200">
          {t.ownerBadge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">{t.ownerTitle}</h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1.5">{t.ownerSub}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">{t.ownerSec1}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput required label={t.ownerNameLabel} voicePrompt={t.ownerNameVoice} value={ownerName} onChangeValue={setOwnerName} placeholder={t.ownerNamePh} />
            <VoiceInput required type="tel" label={t.ownerPhoneLabel} voicePrompt={t.ownerPhoneVoice} value={ownerPhone} onChangeValue={setOwnerPhone} placeholder={t.ownerPhonePh} />
          </div>
        </section>

        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">{t.ownerSec2}</h2>
          <VoiceInput required label={t.roomTitleLabel} voicePrompt={t.roomTitleVoice} value={title} onChangeValue={setTitle} placeholder={t.roomTitlePh} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VoiceInput required label={t.cityLabel} voicePrompt={t.cityVoice} value={city} onChangeValue={setCity} placeholder={t.cityPh} />
            <VoiceInput required label={t.localityLabel} voicePrompt={t.localityVoice} value={locality} onChangeValue={setLocality} placeholder={t.localityPh} />
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">{t.typeLabel}</label>
              <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-medium bg-white">
                <option value="single_room">Single Room</option>
                <option value="lodge">Lodge</option>
                <option value="pg">PG</option>
                <option value="hostel">Hostel</option>
                <option value="1rk">1RK</option>
                <option value="shared_flat">Shared Flat</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput label={t.amenitiesLabel} voicePrompt={t.amenitiesVoice} value={amenitiesText} onChangeValue={setAmenitiesText} placeholder={t.amenitiesPh} />
            <VoiceInput label={t.descLabel} voicePrompt={t.descVoice} value={description} onChangeValue={setDescription} placeholder={t.descPh} />
          </div>
        </section>

        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">{t.ownerSec3}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput required type="number" label={t.rentLabel} voicePrompt={t.rentVoice} value={rent} onChangeValue={setRent} placeholder={t.rentPh} />
            <VoiceInput type="number" label={t.depositLabel} voicePrompt={t.depositVoice} value={securityDeposit} onChangeValue={setSecurityDeposit} placeholder={t.depositPh} />
            <VoiceInput type="number" label={t.elecLabel} voicePrompt={t.elecVoice} value={electricityRatePerUnit} onChangeValue={setElectricityRatePerUnit} placeholder={t.elecPh} />
            <VoiceInput type="number" label={t.coolerLabel} voicePrompt={t.coolerVoice} value={coolerAcCharge} onChangeValue={setCoolerAcCharge} placeholder={t.coolerPh} />
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-amber-50 p-4 rounded-xl border-2 border-amber-200">
            <label className="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
              <input type="checkbox" checked={tiffinAvailable} onChange={(e) => setTiffinAvailable(e.target.checked)} className="w-4 h-4 accent-teal-700" />
              {t.tiffinAvailCheck}
            </label>
            {tiffinAvailable && (
              <input type="number" value={tiffinMonthlyCost} onChange={(e) => setTiffinMonthlyCost(e.target.value)} className="border-2 border-slate-300 rounded-xl px-3 py-1.5 text-sm text-slate-900 font-bold bg-white w-32" />
            )}
          </div>
        </section>

        <section className="bg-white border-2 border-teal-300 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-teal-900">{t.ownerSec4}</h2>
            <button type="button" onClick={captureGps} className="text-xs font-bold bg-teal-50 hover:bg-teal-100 text-teal-900 border-2 border-teal-300 px-3.5 py-2 rounded-xl">
              {geoLocation ? t.gpsLocked : t.gpsBtn}
            </button>
          </div>

          <div className="bg-slate-50 border-2 border-dashed border-teal-400 rounded-2xl p-5">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">{t.roomVideoLabel}</label>
            <input required type="file" accept="video/*" capture="environment" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-700 file:text-white cursor-pointer" />
          </div>

          {status && <div className="text-sm font-bold text-teal-950 bg-teal-50 border-2 border-teal-300 rounded-xl p-3.5">{status}</div>}

          <button type="submit" disabled={submitting} className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-4 rounded-xl text-base shadow-md transition">
            {submitting ? t.publishingRoomBtn : t.publishRoomBtn}
          </button>
        </section>
      </form>
    </main>
  );
}
