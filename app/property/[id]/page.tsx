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
    rent?: number;
    securityDeposit?: number;
    electricityRatePerUnit?: number;
    ownerName?: string;
    ownerPhone?: string;
    phone?: string;
    videoUrl?: string;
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

        {doc.videoUrl && (
          <div className="mt-6">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">Verified Room Video</h2>
            <video
              src={doc.videoUrl}
              controls
              className="max-h-[420px] w-full rounded-xl border border-slate-200 bg-black"
            />
          </div>
        )}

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
