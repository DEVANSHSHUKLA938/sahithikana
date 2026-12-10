import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/app/api/auth/route";

export interface TiffinRecord {
  _id: string;
  kitchenName: string;
  city: string;
  locality?: string;
  monthlyPrice: number;
  trialAvailable?: boolean;
  hygieneNote?: string;
  ownerName?: string;
  ownerPhone?: string;
  isVerified: boolean;
  verificationStatus: "pending_verification" | "verified" | "rejected_broker";
  createdAt: string;
}

const globalForTiffins = globalThis as unknown as {
  __sahithikanaTiffins?: TiffinRecord[];
};

function getTiffinStore(): TiffinRecord[] {
  if (!Array.isArray(globalForTiffins.__sahithikanaTiffins)) {
    globalForTiffins.__sahithikanaTiffins = [];
  }
  return globalForTiffins.__sahithikanaTiffins;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const cityFilter = (searchParams.get("city") || "").trim().toLowerCase();

    const store = getTiffinStore();
    const filtered = cityFilter
      ? store.filter(
          (item) =>
            item.city.toLowerCase().includes(cityFilter) ||
            (item.locality || "").toLowerCase().includes(cityFilter)
        )
      : store;

    return NextResponse.json({ tiffins: filtered }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/tiffins] Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch tiffin services." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getCurrentSessionUser();

    if (!sessionUser || !sessionUser.phone) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in first." },
        { status: 401 }
      );
    }

    if (sessionUser.role !== "tiffin") {
      return NextResponse.json(
        {
          error:
            "Forbidden: Only accounts with the Tiffin Service role can submit tiffin listings.",
        },
        { status: 403 }
      );
    }

    if (sessionUser.verificationStatus !== "verified") {
      return NextResponse.json(
        {
          error: `Forbidden: Tiffin listing requires verified status (current status: ${sessionUser.verificationStatus}).`,
        },
        { status: 403 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;

    const kitchenName =
      typeof body.kitchenName === "string" ? body.kitchenName.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const locality =
      typeof body.locality === "string" ? body.locality.trim() : "";
    const hygieneNote =
      typeof body.hygieneNote === "string" ? body.hygieneNote.trim() : "";
    const trialAvailable =
      typeof body.trialAvailable === "boolean" ? body.trialAvailable : true;
    const monthlyPrice = Number(body.monthlyPrice);

    if (kitchenName.length < 2) {
      return NextResponse.json(
        { error: "Kitchen name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (city.length < 2) {
      return NextResponse.json(
        { error: "City is required." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(monthlyPrice) || monthlyPrice < 300 || monthlyPrice > 50000) {
      return NextResponse.json(
        { error: "Monthly price must be between ₹300 and ₹50,000." },
        { status: 400 }
      );
    }

    const newRecord: TiffinRecord = {
      _id: `tiffin_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      kitchenName,
      city,
      locality,
      monthlyPrice,
      trialAvailable,
      hygieneNote,
      ownerName: sessionUser.name || "Verified Tiffin Provider",
      ownerPhone: sessionUser.phone,
      isVerified: false,
      verificationStatus: "pending_verification",
      createdAt: new Date().toISOString(),
    };

    const store = getTiffinStore();
    store.unshift(newRecord);

    return NextResponse.json({ tiffin: newRecord }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/tiffins] Error:", err);
    return NextResponse.json(
      { error: "Failed to create tiffin listing." },
      { status: 500 }
    );
  }
}