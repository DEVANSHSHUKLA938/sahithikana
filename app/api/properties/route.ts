import { buildSafeRegex } from "@/lib/search";
import { NextResponse } from "next/server";
import * as dbMod from "@/lib/mongodb";
import Property from "@/models/Property";

const connectDB = (dbMod as Record<string, unknown>).default as () => Promise<unknown> ||
  ((dbMod as Record<string, unknown>).connectDB as () => Promise<unknown>);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city")?.trim();
    const priceTier = searchParams.get("priceTier")?.trim();
    const propertyType = searchParams.get("propertyType")?.trim();
    const sort = searchParams.get("sort")?.trim();

    const query: Record<string, unknown> = { isAvailable: true };

    if (city) {
      query.city = buildSafeRegex(city);
    }
    if (priceTier && ["local", "plus", "select"].includes(priceTier)) {
      query.priceTier = priceTier;
    }
    if (propertyType && propertyType !== "all") {
      query.propertyType = propertyType;
    }

    const sortOption: Record<string, 1 | -1> =
      sort === "low_to_high" ? { rent: 1, createdAt: -1 } : { createdAt: -1 };

    await connectDB();
    const properties = await Property.find(query).sort(sortOption).limit(50).lean();

    return NextResponse.json({ properties });
  } catch (error) {
    console.error("Properties GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch properties." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ownerName = String(body.ownerName || "").trim();
    const ownerPhone = String(body.ownerPhone || "").trim();
    const title = String(body.title || "").trim();
    const city = String(body.city || "").trim();
    const locality = String(body.locality || "").trim();
    const rent = Number(body.rent);
    const liveVideoUrl = String(body.liveVideoUrl || "").trim();

    if (!ownerName || !ownerPhone || !title || !city || !locality || !rent || !liveVideoUrl) {
      return NextResponse.json(
        { error: "Owner details, title, city, locality, rent, and live room video are required." },
        { status: 400 }
      );
    }

    const priceTier = rent < 6000 ? "local" : rent <= 12000 ? "plus" : "select";

    await connectDB();
    const created = await Property.create({
      ownerName,
      ownerPhone,
      title,
      description: String(body.description || "").trim(),
      city,
      locality,
      propertyType: body.propertyType || "single_room",
      rent,
      securityDeposit: Number(body.securityDeposit || 0),
      electricityRatePerUnit: Number(body.electricityRatePerUnit || 8),
      coolerAcCharge: Number(body.coolerAcCharge || 0),
      tiffinAvailable: Boolean(body.tiffinAvailable),
      tiffinMonthlyCost: Number(body.tiffinMonthlyCost || 0),
      priceTier,
      liveVideoUrl,
      liveVideoPublicId: body.liveVideoPublicId ? String(body.liveVideoPublicId) : undefined,
      geoLocation: body.geoLocation || undefined,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      isVerified: true,
    });

    return NextResponse.json({ property: created }, { status: 201 });
  } catch (error) {
    console.error("Properties POST Error:", error);
    return NextResponse.json({ error: "Failed to create property listing." }, { status: 500 });
  }
}
