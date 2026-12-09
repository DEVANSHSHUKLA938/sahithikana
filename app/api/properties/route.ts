import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { buildSafeRegex } from "@/lib/search";
import Property from "@/models/Property";

export async function GET(req: Request) {
try {
await connectDB();

const { searchParams } = new URL(req.url);
const city = searchParams.get("city")?.trim() || "";
const propertyType = searchParams.get("propertyType")?.trim() || "";
const maxRentRaw = searchParams.get("maxRent");
const maxRent = maxRentRaw ? Number(maxRentRaw) : NaN;

const query: Record<string, unknown> = {};
if (city) {
  query.city = { $regex: buildSafeRegex(city), $options: "i" };
}
if (propertyType && propertyType !== "all") {
  query.propertyType = propertyType;
}
if (Number.isFinite(maxRent) && maxRent > 0) {
  query.rent = { $lte: maxRent };
}

const properties = await Property.find(query)
  .sort({ createdAt: -1 })
  .limit(30)
  .lean();

return NextResponse.json({ properties });
} catch (err) {
console.error("[GET /api/properties] Error:", err);
return NextResponse.json(
  { error: "Failed to load property listings." },
  { status: 500 }
);
}
}

export async function POST(req: Request) {
try {
await connectDB();

const body = (await req.json()) as Record<string, unknown>;

const title = typeof body.title === "string" ? body.title.trim() : "";
const city = typeof body.city === "string" ? body.city.trim() : "";
const ownerName =
  typeof body.ownerName === "string"
    ? body.ownerName.trim()
    : typeof body.providerName === "string"
      ? body.providerName.trim()
      : "";

const rawRent =
  typeof body.rent === "number"
    ? body.rent
    : typeof body.monthlyRent === "number"
      ? body.monthlyRent
      : Number(body.rent ?? body.monthlyRent ?? 0);

if (!title || !city || !ownerName || !Number.isFinite(rawRent) || rawRent <= 0) {
  return NextResponse.json(
    { error: "Title, city, ownerName, and valid rent are required." },
    { status: 400 }
  );
}

const toNonNegativeNumber = (val: unknown, fallback = 0): number => {
  if (typeof val === "number") return Number.isFinite(val) && val >= 0 ? val : fallback;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }
  return fallback;
};

const amenities = Array.isArray(body.amenities)
  ? body.amenities.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
  : [];

const ownerPhone =
  typeof body.ownerPhone === "string"
    ? body.ownerPhone.trim()
    : typeof body.phone === "string"
      ? body.phone.trim()
      : "";

const phone =
  typeof body.phone === "string" ? body.phone.trim() : ownerPhone;

const created = await Property.create({
  title,
  description: typeof body.description === "string" ? body.description.trim() : "",
  propertyType:
    typeof body.propertyType === "string" && body.propertyType.trim()
      ? body.propertyType.trim()
      : "single_room",
  city,
  locality: typeof body.locality === "string" ? body.locality.trim() : "",
  address: typeof body.address === "string" ? body.address.trim() : "",
  rent: rawRent,
  securityDeposit: toNonNegativeNumber(body.securityDeposit, 0),
  electricityRatePerUnit: toNonNegativeNumber(body.electricityRatePerUnit, 8),
  coolerAcCharge: toNonNegativeNumber(body.coolerAcCharge, 0),
  waterCharge: toNonNegativeNumber(body.waterCharge, 0),
  maintenanceCharge: toNonNegativeNumber(body.maintenanceCharge, 0),
  ownerName,
  ownerPhone,
  phone,
  videoUrl: typeof body.videoUrl === "string" ? body.videoUrl.trim() : "",
  videoPublicId: typeof body.videoPublicId === "string" ? body.videoPublicId.trim() : "",
  amenities,
  genderPreference:
    typeof body.genderPreference === "string" && body.genderPreference.trim()
      ? body.genderPreference.trim()
      : "any",
  furnishing:
    typeof body.furnishing === "string" && body.furnishing.trim()
      ? body.furnishing.trim()
      : "unfurnished",
  isVerified: false,
});

return NextResponse.json(
  { ok: true, id: String(created._id), property: created },
  { status: 201 }
);
} catch (err) {
console.error("[POST /api/properties] Error:", err);
return NextResponse.json(
  { error: "Failed to create property listing." },
  { status: 500 }
);
}
}
