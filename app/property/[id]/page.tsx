import React, { Suspense } from "react";
import Link from "next/link";
import mongoose from "mongoose";
import {
  ArrowLeft,
  Building2,
  Calculator,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UtensilsCrossed,
  Video,
  Zap,
} from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import Property from "@/models/Property";

interface PropertyDetailPageProps {
  params: Promise<{ id: string }>;
}

async function PropertyDetailBody({ params }: PropertyDetailPageProps) {
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-800 shadow-xs">
          <h1 className="text-xl font-extrabold">Invalid Property ID</h1>
          <p className="mt-2 text-sm">Ye room/property link sahi nahi hai.</p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  await connectDB();
  const doc = await Property.findById(id).lean<{
    _id: unknown;
    title?: string;
    description?: string;
    propertyType?: string;
    city?: string;
    locality?: string;
    address?: string;
    amenities?: string[];
    geoLocation?: {
      lat?: number;
      lng?: number;
      capturedAt?: string;
    };
    rent?: number;
    securityDeposit?: number;
    electricityRatePerUnit?: number;
    coolerAcCharge?: number;
    waterCharge?: number;
    maintenanceCharge?: number;
    tiffinAvailable?: boolean;
    tiffinMonthlyCost?: number;
    ownerName?: string;
    ownerPhone?: string;
    phone?: string;
    videoUrl?: string;
    videoCaptureMode?: "live_camera" | "gallery";
    isVerified?: boolean;
  } | null>();

  if (!doc) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-800 shadow-xs">
          <h1 className="text-xl font-extrabold">Property Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            Ye listing mil nahi rahi ya hata di gayi hai.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const contactNumber = doc.ownerPhone || doc.phone || "";
  const cleanDigits = contactNumber.replace(/\D/g, "");
  const waDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
  const waMessage = encodeURIComponent(
    `Hi ${doc.ownerName || "Owner"}, I saw your room "${doc.title || "Verified Room"}" on SahiThikana and want to know availability.`
  );

  const hasExactGeo =
    typeof doc.geoLocation?.lat === "number" &&
    Number.isFinite(doc.geoLocation.lat) &&
    typeof doc.geoLocation?.lng === "number" &&
    Number.isFinite(doc.geoLocation.lng);
  const locationLabel = [doc.address, doc.locality, doc.city]
    .filter(Boolean)
    .join(", ");
  const mapsHref = hasExactGeo
    ? `https://www.google.com/maps?q=${doc.geoLocation!.lat},${doc.geoLocation!.lng}`
    : locationLabel
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationLabel)}`
    : "";

  const monthlyRent = Number(doc.rent || 0);
  const depositAmount = Number(doc.securityDeposit || 0);
  const elecRate = Number(doc.electricityRatePerUnit ?? 8);
  const calcHref = `/calculator?rent=${monthlyRent}&rate=${elecRate}&cooler=${Number(doc.coolerAcCharge || 0)}&tiffin=${doc.tiffinAvailable ? Number(doc.tiffinMonthlyCost || 2500) : 2500}`;
  const tiffinHref = `/tiffin${doc.city ? `?city=${encodeURIComponent(doc.city)}` : ""}`;

  return (
    <>
      <main className="mx-auto max-w-4xl px-4 pt-5 pb-28 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50 hover:text-slate-950 shadow-xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Rooms
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-extrabold text-teal-900">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
            0% Brokerage • Direct Owner
          </span>
        </div>

        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-white/10 space-y-5">
          <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
              {doc.propertyType || "Room Listing"}
            </span>

            {doc.isVerified !== false ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-[11px] font-extrabold text-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                Verified Listing
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/20 border border-amber-400/30 px-3 py-1 text-[11px] font-bold text-amber-200">
                Pending Admin Review
              </span>
            )}

            {doc.videoCaptureMode === "live_camera" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white shadow-xs">
                <Video className="w-3.5 h-3.5" />
                Live Geo-Camera Verified
              </span>
            ) : doc.videoCaptureMode === "gallery" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-[11px] font-extrabold text-amber-200">
                Owner Uploaded Video
              </span>
            ) : null}
          </div>

          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                {doc.title || "Verified Room"}
              </h1>
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-300 font-medium">
                <MapPin className="w-4 h-4 text-emerald-300 shrink-0" />
                {[doc.locality, doc.city].filter(Boolean).join(", ") || "Verified Location"}
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-4 py-3 sm:text-right shrink-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                Monthly Rent
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white">
                ₹{monthlyRent.toLocaleString("en-IN")}
                <span className="text-xs font-semibold text-slate-300">/mo</span>
              </div>
            </div>
          </div>
        </section>

        {doc.videoUrl && (
          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-teal-50 text-teal-900 flex items-center justify-center">
                  <Video className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {doc.videoCaptureMode === "live_camera"
                      ? "Live Geo-Tagged Room Walkthrough"
                      : doc.videoCaptureMode === "gallery"
                      ? "Owner Uploaded Room Video"
                      : "Room Video Walkthrough"}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Inspect actual room lighting, ventilation &amp; surroundings before visiting
                  </p>
                </div>
              </div>
            </div>

            <video
              src={doc.videoUrl}
              controls
              playsInline
              className="max-h-[440px] w-full rounded-2xl border border-slate-200 bg-slate-950 shadow-inner"
            />
          </section>
        )}

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Monthly Rent
            </div>
            <div className="mt-1 text-lg font-black text-slate-900">
              ₹{monthlyRent.toLocaleString("en-IN")}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Security Deposit
            </div>
            <div className="mt-1 text-lg font-black text-slate-900">
              {depositAmount > 0 ? `₹${depositAmount.toLocaleString("en-IN")}` : "Zero / Negotiable"}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              Electricity
            </div>
            <div className="mt-1 text-lg font-black text-slate-900">
              ₹{elecRate}
              <span className="text-xs font-semibold text-slate-500">/unit</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <Building2 className="w-3.5 h-3.5 text-teal-700" />
              Direct Owner
            </div>
            <div className="mt-1 text-sm sm:text-base font-extrabold text-slate-900 truncate">
              {doc.ownerName || "Verified Owner"}
            </div>
          </div>
        </section>

        {(doc.description || (Array.isArray(doc.amenities) && doc.amenities.length > 0)) && (
          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            {doc.description && (
              <div className="space-y-1.5">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  About This Room
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {doc.description}
                </p>
              </div>
            )}

            {Array.isArray(doc.amenities) && doc.amenities.length > 0 && (
              <div className={doc.description ? "border-t border-slate-100 pt-5" : ""}>
                <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  Amenities &amp; Facilities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {doc.amenities.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/90 px-3.5 py-1.5 text-xs font-extrabold text-teal-950"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {mapsHref && (
          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Property Location
                  </h2>
                  {hasExactGeo && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                      <MapPin className="w-3 h-3" />
                      GPS Geo-Tagged
                    </span>
                  )}
                </div>
                {locationLabel && (
                  <p className="text-xs sm:text-sm text-slate-600">{locationLabel}</p>
                )}
                {hasExactGeo && (
                  <p className="font-mono text-[11px] text-slate-500">
                    GPS: {doc.geoLocation!.lat!.toFixed(5)}, {doc.geoLocation!.lng!.toFixed(5)}
                  </p>
                )}
              </div>

              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition shrink-0"
              >
                {hasExactGeo ? "Open Exact Pin in Google Maps" : "View Area on Google Maps"}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-teal-200/90 bg-gradient-to-br from-teal-50 via-emerald-50/70 to-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-teal-900">
              Student Monthly Budget &amp; Food Tools
            </p>
            <p className="text-xs sm:text-sm text-slate-600">
              Check total monthly expense with this room&apos;s exact rent and electricity rate, or explore nearby homestyle tiffin services.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={calcHref}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-900 hover:bg-teal-800 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition"
            >
              <Calculator className="w-4 h-4" />
              Calculate Total Monthly Cost
            </Link>
            <Link
              href={tiffinHref}
              className="inline-flex items-center gap-2 rounded-2xl border border-teal-300 bg-white hover:bg-teal-50 px-4 py-2.5 text-xs font-extrabold text-teal-950 transition"
            >
              <UtensilsCrossed className="w-4 h-4 text-orange-600" />
              Nearby Tiffin Services
            </Link>
          </div>
        </section>
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xl">
        <div className="mx-auto max-w-4xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-500 truncate">
              {doc.ownerName || "Direct Owner"} • 0% Brokerage
            </div>
            <div className="text-base sm:text-lg font-black text-slate-900">
              ₹{monthlyRent.toLocaleString("en-IN")}
              <span className="text-xs font-semibold text-slate-500">/mo</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={calcHref}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-xs font-extrabold text-slate-800 transition"
            >
              <Calculator className="w-4 h-4 text-teal-800" />
              Estimate Cost
            </Link>

            {waDigits && (
              <a
                href={`https://wa.me/${waDigits}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-extrabold text-emerald-900 transition"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                WhatsApp
              </a>
            )}

            {contactNumber ? (
              <a
                href={`tel:${contactNumber}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 transition"
              >
                <Phone className="w-4 h-4" />
                Call ({contactNumber})
              </a>
            ) : (
              <Link
                href={calcHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-900 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                <Calculator className="w-4 h-4" />
                Monthly Cost
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function PropertyDetailPage({ params }: PropertyDetailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-600">
          Loading room details...
        </main>
      }
    >
      <PropertyDetailBody params={params} />
    </Suspense>
  );
}
