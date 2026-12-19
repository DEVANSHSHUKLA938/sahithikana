import React, { Suspense } from "react";
import Link from "next/link";
import mongoose from "mongoose";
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
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
      <h1 className="text-xl font-bold">Invalid Property ID</h1>
      <p className="mt-2 text-sm">Ye room/property link sahi nahi hai.</p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
      >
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
    <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-800">
      <h1 className="text-xl font-bold">Property Not Found</h1>
      <p className="mt-2 text-sm text-slate-600">
        Ye listing mil nahi rahi ya hata di gayi hai.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
      >
        Back to Home
      </Link>
    </div>
  </main>
);
}

const contactNumber = doc.ownerPhone || doc.phone || "";
const hasExactGeo =
  typeof doc.geoLocation?.lat === "number" &&
  Number.isFinite(doc.geoLocation.lat) &&
  typeof doc.geoLocation?.lng === "number" &&
  Number.isFinite(doc.geoLocation.lng);
const locationLabel = [doc.address, doc.locality, doc.city].filter(Boolean).join(", ");
const mapsHref = hasExactGeo
  ? `https://www.google.com/maps?q=${doc.geoLocation!.lat},${doc.geoLocation!.lng}`
  : locationLabel
  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationLabel)}`
  : "";

return (
<main className="mx-auto max-w-4xl px-4 py-8">
  <Link
    href="/"
    className="mb-4 inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
  >
    ← Back to Rooms
  </Link>

  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          {doc.propertyType || "Room Listing"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          {doc.title || "Verified Room"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {[doc.locality, doc.city].filter(Boolean).join(", ")}
        </p>
      </div>
      <div className="text-right">
        <p className="text-2xl font-bold text-slate-900">
          ₹{Number(doc.rent || 0).toLocaleString("en-IN")}
          <span className="text-sm font-normal text-slate-500">/month</span>
        </p>
        {typeof doc.securityDeposit === "number" && doc.securityDeposit > 0 && (
          <p className="text-xs text-slate-600">
            Deposit: ₹{doc.securityDeposit.toLocaleString("en-IN")}
          </p>
        )}
      </div>
    </div>

    {doc.description && (
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
        {doc.description}
      </p>
    )}

    <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
      <div className="rounded-lg bg-slate-50 p-3 text-sm">
        <span className="text-slate-500">Owner: </span>
        <span className="font-semibold text-slate-900">{doc.ownerName || "Owner"}</span>
      </div>
      <div className="rounded-lg bg-slate-50 p-3 text-sm">
        <span className="text-slate-500">Electricity Rate: </span>
        <span className="font-semibold text-slate-900">
          ₹{Number(doc.electricityRatePerUnit ?? 8)}/unit
        </span>
      </div>
    </div>

    {Array.isArray(doc.amenities) && doc.amenities.length > 0 && (
      <div className="mt-6 border-t border-slate-100 pt-5">
        <h2 className="mb-2.5 text-sm font-semibold text-slate-800">
          Amenities &amp; Facilities
        </h2>
        <div className="flex flex-wrap gap-2">
          {doc.amenities.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    )}

    {mapsHref && (
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Property Location
              </h2>
              {hasExactGeo && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  GPS Geo-Tagged
                </span>
              )}
            </div>
            {locationLabel && (
              <p className="mt-1 text-xs text-slate-600">{locationLabel}</p>
            )}
            {hasExactGeo && (
              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                GPS: {doc.geoLocation!.lat!.toFixed(5)}, {doc.geoLocation!.lng!.toFixed(5)}
              </p>
            )}
          </div>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {hasExactGeo ? "Open Exact Pin in Google Maps" : "View Area on Google Maps"}
          </a>
        </div>
      </div>
    )}

    {doc.videoUrl && (
      <div className="mt-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">
            {doc.videoCaptureMode === "live_camera"
              ? "Live Geo-Tagged Room Walkthrough"
              : doc.videoCaptureMode === "gallery"
              ? "Owner Uploaded Room Video"
              : "Room Video Walkthrough"}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {doc.videoCaptureMode === "live_camera" ? (
              <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Live Geo-Camera Verified
              </span>
            ) : doc.videoCaptureMode === "gallery" ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Owner Uploaded Video
              </span>
            ) : null}
            {doc.isVerified === false && (
              <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                Pending Admin Review
              </span>
            )}
          </div>
        </div>
        <video
          src={doc.videoUrl}
          controls
          className="max-h-[420px] w-full rounded-xl border border-slate-200 bg-black"
        />
      </div>
    )}

    <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-teal-900">
        Student Monthly Budget &amp; Food Tools
      </p>
      <p className="mt-0.5 text-xs text-slate-600">
        Check total monthly expense with this room&apos;s exact rent and electricity rate, or explore nearby tiffin services.
      </p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <Link
          href={`/calculator?rent=${Number(doc.rent || 0)}&rate=${Number(doc.electricityRatePerUnit ?? 8)}&cooler=${Number(doc.coolerAcCharge || 0)}&tiffin=${doc.tiffinAvailable ? Number(doc.tiffinMonthlyCost || 2500) : 2500}`}
          className="inline-flex items-center rounded-lg bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900"
        >
          Calculate Total Monthly Cost
        </Link>
        <Link
          href={`/tiffin${doc.city ? `?city=${encodeURIComponent(doc.city)}` : ""}`}
          className="inline-flex items-center rounded-lg border border-teal-300 bg-white px-4 py-2 text-xs font-bold text-teal-900 hover:bg-teal-50"
        >
          Nearby Tiffin Services
        </Link>
      </div>
    </div>

    {contactNumber && (
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={`tel:${contactNumber}`}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Call Owner ({contactNumber})
        </a>
      </div>
    )}
  </div>
</main>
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
