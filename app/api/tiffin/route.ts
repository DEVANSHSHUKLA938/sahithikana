import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { buildSafeRegex } from "@/lib/search";
import Tiffin from "@/models/Tiffin";

export async function GET(req: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city")?.trim() || "";
    const dietary = searchParams.get("dietary")?.trim() || "";
    const mealType = searchParams.get("mealType")?.trim() || "";

    const query: Record<string, unknown> = {};
    if (city) {
      query.city = { $regex: buildSafeRegex(city), $options: "i" };
    }
    if (dietary && dietary !== "all") {
      query.dietary = dietary;
    }
    if (mealType && mealType !== "all") {
      query.mealType = mealType;
    }

    const tiffins = await Tiffin.find(query)
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({ tiffins });
  } catch (err) {
    console.error("[GET /api/tiffin] Error:", err);
    return NextResponse.json(
      { error: "Failed to load tiffin listings." },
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
    const providerName =
      typeof body.providerName === "string"
        ? body.providerName.trim()
        : typeof body.ownerName === "string"
          ? body.ownerName.trim()
          : "";

    const rawPrice =
      typeof body.pricePerMonth === "number"
        ? body.pricePerMonth
        : typeof body.price === "number"
          ? body.price
          : Number(body.pricePerMonth ?? body.price ?? 0);

    if (!title || !city || !providerName || !Number.isFinite(rawPrice) || rawPrice <= 0) {
      return NextResponse.json(
        { error: "Title, city, providerName, and valid pricePerMonth are required." },
        { status: 400 }
      );
    }

    const rawDietary =
      typeof body.dietary === "string"
        ? body.dietary
        : typeof body.foodType === "string"
          ? body.foodType
          : "pure_veg";

    const dietary = rawDietary === "veg_nonveg" ? "veg_nonveg" : "pure_veg";
    const mealType =
      typeof body.mealType === "string" && body.mealType.trim()
        ? body.mealType.trim()
        : "lunch_dinner";

    const kitchenName =
      typeof body.kitchenName === "string" ? body.kitchenName.trim() : title;
    const locality =
      typeof body.locality === "string" ? body.locality.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const providerPhone =
      typeof body.providerPhone === "string"
        ? body.providerPhone.trim()
        : typeof body.phone === "string"
          ? body.phone.trim()
          : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : providerPhone;
    const videoUrl =
      typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
    const videoPublicId =
      typeof body.videoPublicId === "string" ? body.videoPublicId.trim() : "";

    const created = await Tiffin.create({
      title,
      description,
      kitchenName,
      city,
      locality,
      pricePerMonth: rawPrice,
      mealType,
      dietary,
      providerName,
      providerPhone,
      phone,
      videoUrl,
      videoPublicId,
      isVerified: false,
    });

    return NextResponse.json(
      { ok: true, id: String(created._id), tiffin: created },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/tiffin] Error:", err);
    return NextResponse.json(
      { error: "Failed to create tiffin listing." },
      { status: 500 }
    );
  }
}