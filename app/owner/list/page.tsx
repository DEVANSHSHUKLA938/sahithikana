"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validateVideoFile } from "@/lib/videoValidation";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";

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

interface CreatePropertyResponse {
  ok?: boolean;
  id?: string;
  property?: { _id?: string };
  error?: string;
}

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
}

interface AuthSessionResponse {
  user?: SessionUser | null;
}

type LangDict = Record<string, string | undefined>;
type VerifiedRole = "none" | "tenant" | "owner" | "admin";

function readLabel(dict: unknown, key: string, fallback: string): string {
  if (!dict || typeof dict !== "object") return fallback;
  const val = (dict as LangDict)[key];
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

function normalizeRole(raw: unknown): VerifiedRole {
  if (typeof raw !== "string") return "none";
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "tenant" || cleaned === "owner" || cleaned === "admin") {
    return cleaned;
  }
  return "none";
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

export default function OwnerListPage() {
  const router = useRouter();
  const { t } = useLang();

  const [roleChecked, setRoleChecked] = useState(false);
  const [role, setRole] = useState<VerifiedRole>("none");
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);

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

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function syncServerSession() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as AuthSessionResponse;
        if (!active) return;

        const user = data.user || null;
        const serverRole = normalizeRole(user?.role);
        setSessionUser(user);
        setRole(serverRole);

        if (user?.name && !ownerName) {
          setOwnerName(user.name);
        }
        if (user?.phone && !ownerPhone) {
          setOwnerPhone(user.phone);
        }
      } catch (err) {
        console.error("[OwnerListPage] Failed to verify server session:", err);
        if (active) {
          setSessionUser(null);
          setRole("none");
        }
      } finally {
        if (active) {
          setRoleChecked(true);
        }
      }
    }

    void syncServerSession();

    const handleAuthChange = () => {
      void syncServerSession();
    };

    window.addEventListener("sahithikana-auth-change", handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener("sahithikana-auth-change", handleAuthChange);
    };
  }, [ownerName, ownerPhone]);

  async function verifyCurrentRole(): Promise<VerifiedRole> {
    try {
      const res = await fetch("/api/auth", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as AuthSessionResponse;
      const verified = normalizeRole(data.user?.role);
      setSessionUser(data.user || null);
      setRole(verified);
      return verified;
    } catch {
      return "none";
    }
  }

  function captureGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setIsError(true);
      setStatus("GPS location is not supported on this device.");
      return;
    }

    setIsError(false);
    setStatus("Capturing GPS coordinates...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setIsError(false);
        setStatus("GPS location locked.");
      },
      (err) => {
        console.error("[OwnerListPage] GPS error:", err);
        setIsError(true);
        setStatus("Unable to capture GPS location. Please allow location permission and try again.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function submitListing() {
    const currentRole = await verifyCurrentRole();
    if (currentRole !== "owner" && currentRole !== "admin") {
      setIsError(true);
      setCanRetry(false);
      setStatus("Only verified Owner or Admin accounts can publish room listings.");
      return;
    }

    const vCheck = validateVideoFile(videoFile);
    if (!vCheck.ok) {
      setIsError(true);
      setCanRetry(false);
      setStatus(vCheck.error || "Please select a valid video file (up to 100 MB).");
      return;
    }

    setSubmitting(true);
    setIsError(false);
    setCanRetry(false);
    setUploadProgress(0);

    try {
      setStatus("Step 1/3: Preparing secure upload signature...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ folder: "sahithikana_rooms" }),
      });
      const signData = (await signRes.json()) as SignUploadResponse;
      if (
        !signRes.ok ||
        !signData.cloudName ||
        !signData.apiKey ||
        !signData.signature ||
        !signData.timestamp
      ) {
        throw new Error(signData.error || "Failed to sign upload request.");
      }

      setStatus("Step 2/3: Uploading room walkthrough video (0%)...");
      const cloudFd = new FormData();
      cloudFd.append("file", videoFile as File);
      cloudFd.append("api_key", signData.apiKey);
      cloudFd.append("timestamp", String(signData.timestamp));
      cloudFd.append("signature", signData.signature);
      cloudFd.append("folder", signData.folder || "sahithikana_rooms");

      const uploadEndpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/video/upload`;
      const uploadData = await uploadVideoWithProgress(uploadEndpoint, cloudFd, (pct) => {
        setUploadProgress(pct);
        setStatus(`Step 2/3: Uploading room walkthrough video (${pct}%)...`);
      });

      if (!uploadData.secure_url) {
        throw new Error("Video upload completed without a valid media URL.");
      }

      setStatus("Step 3/3: Publishing property listing...");
      const amenities = amenitiesText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const createRes = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ownerName: ownerName.trim(),
          ownerPhone: ownerPhone.trim(),
          phone: ownerPhone.trim(),
          title: title.trim(),
          description: description.trim(),
          city: city.trim(),
          locality: locality.trim(),
          propertyType,
          rent: Number(rent),
          securityDeposit: Number(securityDeposit || 0),
          electricityRatePerUnit: Number(electricityRatePerUnit || 8),
          coolerAcCharge: Number(coolerAcCharge || 0),
          tiffinAvailable,
          tiffinMonthlyCost: tiffinAvailable ? Number(tiffinMonthlyCost || 0) : 0,
          videoUrl: uploadData.secure_url,
          videoPublicId: uploadData.public_id || "",
          geoLocation: geoLocation
            ? { ...geoLocation, capturedAt: new Date().toISOString() }
            : undefined,
          amenities,
        }),
      });

      const createData = (await createRes.json()) as CreatePropertyResponse;
      if (!createRes.ok) {
        throw new Error(createData.error || "Failed to publish room listing.");
      }

      const createdId = createData.property?._id || createData.id;
      if (createdId) {
        router.push(`/property/${createdId}`);
      } else {
        router.push("/");
      }
    } catch (err: unknown) {
      console.error("[OwnerListPage] Submit error:", err);
      const message = err instanceof Error ? err.message : "Failed to publish listing.";
      setIsError(true);
      setCanRetry(true);
      setStatus(`Error: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitListing();
  }

  if (!roleChecked) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 text-center text-sm font-bold text-slate-700 animate-pulse">
          Verifying session and owner access...
        </div>
      </main>
    );
  }

  if (!sessionUser || role === "none") {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border-2 border-teal-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <span className="inline-block text-xs font-bold uppercase tracking-wider bg-teal-100 text-teal-900 px-3 py-1 rounded-full">
            Authentication Required
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Sign In With an Owner Account to List Rooms
          </h1>
          <p className="text-sm text-slate-600">
            Listing rooms requires an authenticated owner session. Please sign in to continue.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/login?next=/owner/list&role=owner"
              className="rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-bold px-4 py-2.5"
            >
              Sign In to Continue
            </Link>
            <Link
              href="/"
              className="rounded-xl border-2 border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold px-4 py-2.5"
            >
              Browse Listings
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (role !== "owner" && role !== "admin") {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border-2 border-amber-300 rounded-3xl p-6 sm:p-8 shadow-md space-y-4">
          <span className="inline-block text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
            Role Restricted
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Owner Access Required to List Rooms
          </h1>
          <p className="text-sm text-slate-600">
            Current account role: <span className="font-bold uppercase text-slate-900">{role}</span>.
            Tenant accounts cannot publish room listings directly. Sign in with an approved owner account to continue.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/login?next=/owner/list&role=owner"
              className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold px-4 py-2.5"
            >
              Sign In as Owner
            </Link>
            <Link
              href="/"
              className="rounded-xl border-2 border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold px-4 py-2.5"
            >
              Return to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6">
      <div className="bg-gradient-to-r from-teal-800 to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-md mb-6">
        <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-amber-200">
          {readLabel(t, "ownerBadge", "Owner Listing")}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
          {readLabel(t, "ownerTitle", "List Your Room or Property")}
        </h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1.5">
          {readLabel(t, "ownerSub", "Transparent rent, electricity rate, and real video walkthrough")}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">
            {readLabel(t, "ownerSec1", "1. Owner Details")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput
              required
              label={readLabel(t, "ownerNameLabel", "Owner Name")}
              voicePrompt={readLabel(t, "ownerNameVoice", "Speak owner full name")}
              value={ownerName}
              onChangeValue={setOwnerName}
              placeholder={readLabel(t, "ownerNamePh", "e.g. Ramesh Verma")}
            />
            <VoiceInput
              required
              type="tel"
              label={readLabel(t, "ownerPhoneLabel", "Phone / WhatsApp Number")}
              voicePrompt={readLabel(t, "ownerPhoneVoice", "Speak 10-digit mobile number")}
              value={ownerPhone}
              onChangeValue={setOwnerPhone}
              placeholder={readLabel(t, "ownerPhonePh", "e.g. 9876543210")}
            />
          </div>
        </section>

        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">
            {readLabel(t, "ownerSec2", "2. Room & Location Details")}
          </h2>
          <VoiceInput
            required
            label={readLabel(t, "roomTitleLabel", "Listing Title")}
            voicePrompt={readLabel(t, "roomTitleVoice", "Speak room title")}
            value={title}
            onChangeValue={setTitle}
            placeholder={readLabel(t, "roomTitlePh", "e.g. Furnished Single Room near Market")}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VoiceInput
              required
              label={readLabel(t, "cityLabel", "City")}
              voicePrompt={readLabel(t, "cityVoice", "Speak city name")}
              value={city}
              onChangeValue={setCity}
              placeholder={readLabel(t, "cityPh", "e.g. Sonbhadra")}
            />
            <VoiceInput
              required
              label={readLabel(t, "localityLabel", "Locality / Area")}
              voicePrompt={readLabel(t, "localityVoice", "Speak locality name")}
              value={locality}
              onChangeValue={setLocality}
              placeholder={readLabel(t, "localityPh", "e.g. Robertsganj")}
            />
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                {readLabel(t, "typeLabel", "Property Type")}
              </label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-medium bg-white"
              >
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
            <VoiceInput
              label={readLabel(t, "amenitiesLabel", "Amenities (comma separated)")}
              voicePrompt={readLabel(t, "amenitiesVoice", "Speak amenities like WiFi, RO water, parking")}
              value={amenitiesText}
              onChangeValue={setAmenitiesText}
              placeholder={readLabel(t, "amenitiesPh", "WiFi, RO Water, Parking")}
            />
            <VoiceInput
              label={readLabel(t, "descLabel", "Description")}
              voicePrompt={readLabel(t, "descVoice", "Speak room details or rules")}
              value={description}
              onChangeValue={setDescription}
              placeholder={readLabel(t, "descPh", "Room rules, ventilation, nearby landmarks")}
            />
          </div>
        </section>

        <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-teal-900 border-b border-slate-100 pb-2">
            {readLabel(t, "ownerSec3", "3. Rent & Charges")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput
              required
              type="number"
              label={readLabel(t, "rentLabel", "Monthly Rent (₹)")}
              voicePrompt={readLabel(t, "rentVoice", "Speak monthly rent in rupees")}
              value={rent}
              onChangeValue={setRent}
              placeholder={readLabel(t, "rentPh", "e.g. 4500")}
            />
            <VoiceInput
              type="number"
              label={readLabel(t, "depositLabel", "Security Deposit (₹)")}
              voicePrompt={readLabel(t, "depositVoice", "Speak security deposit amount")}
              value={securityDeposit}
              onChangeValue={setSecurityDeposit}
              placeholder={readLabel(t, "depositPh", "e.g. 4500")}
            />
            <VoiceInput
              type="number"
              label={readLabel(t, "elecLabel", "Electricity Rate / Unit (₹)")}
              voicePrompt={readLabel(t, "elecVoice", "Speak electricity charge per unit")}
              value={electricityRatePerUnit}
              onChangeValue={setElectricityRatePerUnit}
              placeholder={readLabel(t, "elecPh", "e.g. 8")}
            />
            <VoiceInput
              type="number"
              label={readLabel(t, "coolerLabel", "Cooler / AC Charge (₹)")}
              voicePrompt={readLabel(t, "coolerVoice", "Speak cooler or AC monthly charge")}
              value={coolerAcCharge}
              onChangeValue={setCoolerAcCharge}
              placeholder={readLabel(t, "coolerPh", "e.g. 0")}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-amber-50 p-4 rounded-xl border-2 border-amber-200">
            <label className="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={tiffinAvailable}
                onChange={(e) => setTiffinAvailable(e.target.checked)}
                className="w-4 h-4 accent-teal-700"
              />
              {readLabel(t, "tiffinAvailCheck", "Tiffin Available")}
            </label>
            {tiffinAvailable && (
              <input
                type="number"
                value={tiffinMonthlyCost}
                onChange={(e) => setTiffinMonthlyCost(e.target.value)}
                className="border-2 border-slate-300 rounded-xl px-3 py-1.5 text-sm text-slate-900 font-bold bg-white w-32"
              />
            )}
          </div>
        </section>

        <section className="bg-white border-2 border-teal-300 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-teal-900">
              {readLabel(t, "ownerSec4", "4. Video Walkthrough & Location")}
            </h2>
            <button
              type="button"
              onClick={captureGps}
              className="text-xs font-bold bg-teal-50 hover:bg-teal-100 text-teal-900 border-2 border-teal-300 px-3.5 py-2 rounded-xl cursor-pointer"
            >
              {geoLocation
                ? readLabel(t, "gpsLocked", "GPS Locked")
                : readLabel(t, "gpsBtn", "Capture GPS")}
            </button>
          </div>

          <div className="bg-slate-50 border-2 border-dashed border-teal-400 rounded-2xl p-5">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              {readLabel(t, "roomVideoLabel", "Room Video (Max 100 MB)")}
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
              className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-700 file:text-white cursor-pointer"
            />
          </div>

          {submitting && uploadProgress > 0 && (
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
              className={`text-sm font-bold rounded-xl p-3.5 border-2 flex flex-wrap items-center justify-between gap-3 ${
                isError
                  ? "text-red-900 bg-red-50 border-red-300"
                  : "text-teal-950 bg-teal-50 border-teal-300"
              }`}
            >
              <span>{status}</span>
              {canRetry && !submitting && (
                <button
                  type="button"
                  onClick={() => {
                    void submitListing();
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
            disabled={submitting}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-4 rounded-xl text-base shadow-md transition cursor-pointer"
          >
            {submitting
              ? readLabel(t, "publishingRoomBtn", "Publishing Room...")
              : readLabel(t, "publishRoomBtn", "Publish Room")}
          </button>
        </section>
      </form>
    </main>
  );
}