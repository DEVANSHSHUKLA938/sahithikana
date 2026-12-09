"use client";

import React, { useEffect, useState } from "react";
import { validateVideoFile } from "@/lib/videoValidation";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";

interface TiffinItem {
  _id: string;
  providerName: string;
  providerPhone?: string;
  phone?: string;
  kitchenName?: string;
  title?: string;
  city: string;
  locality?: string;
  dietary?: "pure_veg" | "veg_nonveg" | string;
  foodType?: "pure_veg" | "veg_nonveg" | string;
  trialPrice3Days?: number;
  pricePerMonth?: number;
  monthlyPrice?: number;
  menuSample?: string;
  description?: string;
  videoUrl?: string;
  liveVideoUrl?: string;
}

interface SignUploadResponse {
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  error?: string;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

interface CreateTiffinResponse {
  ok?: boolean;
  id?: string;
  error?: string;
}

type LangDict = Record<string, string | undefined>;
type ActiveRole = "" | "tenant" | "owner" | "admin";

function readLabel(dict: unknown, key: string, fallback: string): string {
  if (!dict || typeof dict !== "object") return fallback;
  const val = (dict as LangDict)[key];
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

function readStoredRole(): ActiveRole {
  if (typeof window === "undefined") return "";
  try {
    const raw = (window.localStorage.getItem("sahithikana_role") || "").trim().toLowerCase();
    if (raw === "tenant" || raw === "owner" || raw === "admin") {
      return raw;
    }
    return "";
  } catch (err) {
    console.error("[TiffinPage] Failed to read role:", err);
    return "";
  }
}

function uploadVideoWithProgress(
  url: string,
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<CloudinaryUploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(100, Math.max(1, Math.round((event.loaded / event.total) * 100)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as CloudinaryUploadResponse;
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          onProgress(100);
          resolve(parsed);
        } else {
          reject(new Error(parsed.error?.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error("Invalid upload server response"));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading video"));
    };

    xhr.onabort = () => {
      reject(new Error("Video upload was cancelled"));
    };

    xhr.send(formData);
  });
}

export default function TiffinPage() {
  const { t } = useLang();

  const [role, setRole] = useState<ActiveRole>("");
  const [roleNotice, setRoleNotice] = useState("");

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

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const [saving, setSaving] = useState(false);

  const canListTiffin = role === "owner" || role === "admin";

  useEffect(() => {
    const syncRole = () => {
      const nextRole = readStoredRole();
      setRole(nextRole);
      if (nextRole === "owner" || nextRole === "admin") {
        setRoleNotice("");
      } else {
        setShowForm(false);
      }
    };

    syncRole();
    window.addEventListener("sahithikana-role-change", syncRole);
    window.addEventListener("storage", syncRole);

    return () => {
      window.removeEventListener("sahithikana-role-change", syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, []);

  function activateOwnerRole() {
    try {
      window.localStorage.setItem("sahithikana_role", "owner");
      window.dispatchEvent(new Event("sahithikana-role-change"));
    } catch (err) {
      console.error("[TiffinPage] Failed to activate owner role:", err);
    }
    setRole("owner");
    setRoleNotice("");
    setShowForm(true);
  }

  function handleToggleForm() {
    const active = readStoredRole();
    setRole(active);
    if (active !== "owner" && active !== "admin") {
      setShowForm(false);
      setRoleNotice(
        "Sirf Owner ya Admin role hi Tiffin list kar sakta hai. Neeche 'Switch to Owner Role' dabakar Owner role chunein."
      );
      return;
    }
    setRoleNotice("");
    setShowForm((prev) => !prev);
  }

  async function loadTiffins(searchCity = "") {
    setLoading(true);
    try {
      const trimmed = searchCity.trim();
      const url = trimmed
        ? `/api/tiffin?city=${encodeURIComponent(trimmed)}`
        : "/api/tiffin";
      const res = await fetch(url);
      const data = (await res.json()) as { tiffins?: TiffinItem[] };
      setTiffins(Array.isArray(data.tiffins) ? data.tiffins : []);
    } catch (err) {
      console.error("[TiffinPage] Failed to load tiffins:", err);
      setTiffins([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTiffins();
  }, []);

  async function submitTiffin() {
    const active = readStoredRole();
    if (active !== "owner" && active !== "admin") {
      setIsError(true);
      setCanRetry(false);
      setStatus("Unauthorized: Only Owner or Admin role can publish a tiffin listing.");
      return;
    }

    const vCheck = validateVideoFile(videoFile);
    if (!vCheck.ok) {
      setIsError(true);
      setCanRetry(false);
      setStatus(vCheck.error || "Please select a valid video file (max 100 MB).");
      return;
    }

    setSaving(true);
    setIsError(false);
    setCanRetry(false);
    setUploadProgress(0);

    try {
      setStatus("Step 1/3: Preparing secure upload signature...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "sahithikana_tiffins" }),
      });
      const signData = (await signRes.json()) as SignUploadResponse;
      if (
        !signRes.ok ||
        !signData.cloudName ||
        !signData.apiKey ||
        !signData.signature ||
        !signData.timestamp
      ) {
        throw new Error(signData.error || "Failed to sign upload request");
      }

      setStatus("Step 2/3: Uploading kitchen walkthrough video (0%)...");
      const fd = new FormData();
      fd.append("file", videoFile as File);
      fd.append("api_key", signData.apiKey);
      fd.append("timestamp", String(signData.timestamp));
      fd.append("signature", signData.signature);
      fd.append("folder", signData.folder || "sahithikana_tiffins");

      const uploadEndpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/video/upload`;
      const upData = await uploadVideoWithProgress(uploadEndpoint, fd, (pct) => {
        setUploadProgress(pct);
        setStatus(`Step 2/3: Uploading kitchen walkthrough video (${pct}%)...`);
      });

      if (!upData.secure_url) {
        throw new Error("Video upload did not return a valid URL");
      }

      setStatus("Step 3/3: Publishing tiffin listing...");
      const parsedMonthlyPrice = Number(monthlyPrice);
      const parsedTrialPrice = Number(trialPrice3Days || 150);
      const resolvedMenu = menuSample.trim() || "4 Roti, Dal, Sabzi, Rice, Salad";
      const resolvedKitchen = kitchenName.trim() || providerName.trim();

      const saveRes = await fetch("/api/tiffin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-sahithikana-role": active,
        },
        body: JSON.stringify({
          title: resolvedKitchen,
          providerName: providerName.trim(),
          providerPhone: providerPhone.trim(),
          phone: providerPhone.trim(),
          kitchenName: resolvedKitchen,
          city: city.trim(),
          locality: locality.trim(),
          dietary: foodType,
          foodType,
          trialPrice3Days: Number.isFinite(parsedTrialPrice) ? parsedTrialPrice : 150,
          pricePerMonth: parsedMonthlyPrice,
          monthlyPrice: parsedMonthlyPrice,
          menuSample: resolvedMenu,
          description: resolvedMenu,
          videoUrl: upData.secure_url,
          videoPublicId: upData.public_id || "",
          liveVideoUrl: upData.secure_url,
          actorRole: active,
        }),
      });

      const saveData = (await saveRes.json()) as CreateTiffinResponse;
      if (!saveRes.ok) {
        throw new Error(saveData.error || "Failed to save tiffin");
      }

      setIsError(false);
      setCanRetry(false);
      setStatus("Tiffin listing published successfully.");
      setShowForm(false);
      setVideoFile(null);
      await loadTiffins(cityFilter);
    } catch (err: unknown) {
      console.error("[TiffinPage] Publish error:", err);
      const message = err instanceof Error ? err.message : "Failed to publish tiffin";
      setIsError(true);
      setCanRetry(true);
      setStatus(`Error: ${message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishTiffin(e: React.FormEvent) {
    e.preventDefault();
    await submitTiffin();
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <section className="bg-gradient-to-r from-amber-700 via-orange-600 to-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-amber-100">
            {readLabel(t, "tiffinBadge", "Home & Mess Tiffin")}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
            {readLabel(t, "tiffinTitle", "Verified Tiffin & Mess Services")}
          </h1>
          <p className="text-xs sm:text-sm text-amber-50 mt-1.5">
            {readLabel(t, "tiffinSub", "Watch kitchen videos, check trial pricing, and book via WhatsApp")}
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleForm}
          className="bg-white text-slate-900 hover:bg-amber-50 font-extrabold px-5 py-3 rounded-xl text-sm shadow-sm cursor-pointer"
        >
          {showForm
            ? readLabel(t, "tiffinCloseBtn", "Close Form")
            : readLabel(t, "tiffinAddBtn", "+ List Your Tiffin")}
        </button>
      </section>

      {!canListTiffin && roleNotice && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Owner Role Required
            </div>
            <p className="text-sm font-semibold text-slate-800">{roleNotice}</p>
          </div>
          <button
            type="button"
            onClick={activateOwnerRole}
            className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold px-4 py-2.5 cursor-pointer"
          >
            Switch to Owner Role
          </button>
        </div>
      )}

      {showForm && canListTiffin && (
        <form
          onSubmit={handlePublishTiffin}
          className="bg-white border-2 border-orange-300 rounded-3xl p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
            {readLabel(t, "tiffinFormTitle", "List Tiffin Service")}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput
              required
              label={readLabel(t, "tiffinProviderLabel", "Provider Name")}
              voicePrompt={readLabel(t, "tiffinProviderVoice", "Speak tiffin provider name")}
              value={providerName}
              onChangeValue={setProviderName}
            />
            <VoiceInput
              required
              type="tel"
              label={readLabel(t, "tiffinPhoneLabel", "Phone / WhatsApp Number")}
              voicePrompt={readLabel(t, "tiffinPhoneVoice", "Speak phone number")}
              value={providerPhone}
              onChangeValue={setProviderPhone}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VoiceInput
              required
              label={readLabel(t, "tiffinKitchenLabel", "Kitchen / Mess Name")}
              voicePrompt={readLabel(t, "tiffinKitchenVoice", "Speak kitchen name")}
              value={kitchenName}
              onChangeValue={setKitchenName}
            />
            <VoiceInput
              required
              label={readLabel(t, "cityLabel", "City")}
              voicePrompt={readLabel(t, "cityVoice", "Speak city name")}
              value={city}
              onChangeValue={setCity}
            />
            <VoiceInput
              required
              label={readLabel(t, "localityLabel", "Locality")}
              voicePrompt={readLabel(t, "localityVoice", "Speak locality name")}
              value={locality}
              onChangeValue={setLocality}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                {readLabel(t, "tiffinFoodTypeLabel", "Food Type")}
              </label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as "pure_veg" | "veg_nonveg")}
                className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-bold bg-white"
              >
                <option value="pure_veg">{readLabel(t, "tiffinPureVeg", "Pure Veg")}</option>
                <option value="veg_nonveg">
                  {readLabel(t, "tiffinBothVegNonVeg", "Veg & Non-Veg")}
                </option>
              </select>
            </div>
            <VoiceInput
              required
              type="number"
              label={readLabel(t, "tiffinTrialLabel", "3-Day Trial Price (₹)")}
              voicePrompt={readLabel(t, "tiffinTrialVoice", "Speak 3-day trial price")}
              value={trialPrice3Days}
              onChangeValue={setTrialPrice3Days}
            />
            <VoiceInput
              required
              type="number"
              label={readLabel(t, "tiffinMonthlyLabel", "Monthly Price (₹)")}
              voicePrompt={readLabel(t, "tiffinMonthlyVoice", "Speak monthly tiffin price")}
              value={monthlyPrice}
              onChangeValue={setMonthlyPrice}
            />
          </div>

          <VoiceInput
            required
            label={readLabel(t, "tiffinMenuLabel", "Sample Menu")}
            voicePrompt={readLabel(t, "tiffinMenuVoice", "Speak sample menu items")}
            value={menuSample}
            onChangeValue={setMenuSample}
          />

          <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-2xl p-4">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              {readLabel(t, "tiffinVideoLabel", "Kitchen Video (Max 100 MB)")}
            </label>
            <input
              required
              type="file"
              accept="video/*"
              capture="environment"
              onChange={(e) => {
                setVideoFile(e.target.files?.[0] || null);
                setIsError(false);
                setCanRetry(false);
              }}
              className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-600 file:text-white cursor-pointer"
            />
          </div>

          {saving && uploadProgress > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-teal-900">
                <span>Upload Progress</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {status && (
            <div
              className={`text-sm font-bold rounded-xl p-3 border flex flex-wrap items-center justify-between gap-3 ${
                isError
                  ? "text-red-900 bg-red-50 border-red-300"
                  : "text-teal-950 bg-teal-50 border-teal-300"
              }`}
            >
              <span>{status}</span>
              {canRetry && !saving && (
                <button
                  type="button"
                  onClick={() => {
                    void submitTiffin();
                  }}
                  className="rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-extrabold py-3.5 rounded-xl text-sm cursor-pointer"
          >
            {saving ? "Publishing..." : readLabel(t, "tiffinPublishBtn", "Publish Tiffin")}
          </button>
        </form>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadTiffins(cityFilter);
        }}
        className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          placeholder={readLabel(t, "tiffinSearchPh", "Search tiffin by city...")}
          className="flex-1 border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-medium"
        />
        <button
          type="submit"
          className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-6 py-2.5 rounded-xl text-sm cursor-pointer"
        >
          {readLabel(t, "tiffinSearchBtn", "Search")}
        </button>
      </form>

      {loading ? (
        <div className="text-center py-10 text-sm font-semibold text-teal-800">
          Loading tiffins...
        </div>
      ) : tiffins.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-amber-300 rounded-3xl p-10 text-center space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {readLabel(t, "tiffinEmptyTitle", "No Tiffin Listings Found")}
          </h2>
          <p className="text-sm text-slate-600">
            {readLabel(
              t,
              "tiffinEmptySub",
              "Be the first to list a verified kitchen or mess in this area."
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              if (canListTiffin) {
                setShowForm(true);
              } else {
                handleToggleForm();
              }
            }}
            className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-sm cursor-pointer"
          >
            + List Your Tiffin
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiffins.map((tf) => {
            const kitchenLabel = tf.kitchenName || tf.title || tf.providerName;
            const phoneNum = tf.providerPhone || tf.phone || "";
            const videoSrc = tf.videoUrl || tf.liveVideoUrl || "";
            const monthlyRate = tf.pricePerMonth ?? tf.monthlyPrice ?? 2500;
            const trialRate = tf.trialPrice3Days ?? 150;
            const areaLabel = tf.locality ? `${tf.locality}, ${tf.city}` : tf.city;
            const menuText = tf.menuSample || tf.description || "";

            const trialWa = buildWhatsAppLink(
              phoneNum,
              `Namaste ${tf.providerName}, I saw '${kitchenLabel}' on SahiThikana and want to book a 3-Day Tiffin Trial (Rs ${trialRate}) in ${areaLabel}.`
            );

            return (
              <div
                key={tf._id}
                className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col"
              >
                <div className="bg-slate-950 aspect-video relative">
                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-300">
                      No video available
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs font-bold text-teal-800">{areaLabel}</div>
                    <h3 className="font-extrabold text-slate-900 text-base mt-0.5">
                      {kitchenLabel}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{menuText}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-extrabold text-orange-700">
                        ₹{trialRate} (3 Days)
                      </span>
                      <span className="font-extrabold text-slate-900">₹{monthlyRate}/mo</span>
                    </div>
                    <a
                      href={trialWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full text-center bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 rounded-xl text-xs"
                    >
                      {readLabel(t, "tiffinBookTrialBtn", "Book 3-Day Trial on WhatsApp")}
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