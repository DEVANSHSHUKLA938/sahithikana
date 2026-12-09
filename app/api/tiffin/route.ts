import { buildSafeRegex } from "@/lib/search";
import { NextResponse } from "next/server";
import * as dbMod from "@/lib/mongodb";
import Tiffin from "@/models/Tiffin";

const connectDB = (dbMod as Record<string, unknown>).default as () => Promise<unknown> ||
  ((dbMod as Record<string, unknown>).connectDB as () => Promise<unknown>);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city")?.trim();
    const query: Record<string, unknown> = {};
    if (city) query.city = buildSafeRegex(city);

    await connectDB();
    const tiffins = await Tiffin.find(query).sort({ createdAt: -1 }).limit(40).lean();
    return NextResponse.json({ tiffins });
  } catch (error) {
    console.error("Tiffin GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch tiffins." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const providerName = String(body.providerName || "").trim();
    const providerPhone = String(body.providerPhone || "").trim();
    const kitchenName = String(body.kitchenName || "").trim();
    const city = String(body.city || "").trim();
    const locality = String(body.locality || "").trim();
    const monthlyPrice = Number(body.monthlyPrice);
    const menuSample = String(body.menuSample || "").trim();
    const liveVideoUrl = String(body.liveVideoUrl || "").trim();

    if (!providerName || !providerPhone || !kitchenName || !city || !locality || !monthlyPrice || !liveVideoUrl) {
      return NextResponse.json(
        { error: "All kitchen details, monthly price, and live kitchen video are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const created = await Tiffin.create({
      providerName,
      providerPhone,
      kitchenName,
      city,
      locality,
      foodType: body.foodType === "veg_nonveg" ? "veg_nonveg" : "pure_veg",
      trialPrice3Days: Number(body.trialPrice3Days || 150),
      monthlyPrice,
      menuSample: menuSample || "4 Roti, Dal, Sabzi, Rice, Salad",
      liveVideoUrl,
      isVerified: true,
    });

    return NextResponse.json({ tiffin: created }, { status: 201 });
  } catch (error) {
    console.error("Tiffin POST Error:", error);
    return NextResponse.json({ error: "Failed to publish tiffin listing." }, { status: 500 });
  }
}
