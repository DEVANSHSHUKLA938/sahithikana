import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/app/api/auth/route";

export interface TiffinListing {
  id: string;
  kitchenName: string;
  ownerName: string;
  ownerPhone: string;
  city: string;
  locality: string;
  mealType: string;
  monthlyPriceInr: number;
  trialPriceInr: number;
  isVerified: boolean;
  createdAt: string;
}

const DEFAULT_VERIFIED_TIFFINS: TiffinListing[] = [
  {
    id: "tfn_seed_1",
    kitchenName: "Ghar Ki Rasoi Tiffin",
    ownerName: "Sunita Devi",
    ownerPhone: "9800011122",
    city: "Prayagraj",
    locality: "Civil Lines",
    mealType: "Homestyle Veg (Lunch + Dinner)",
    monthlyPriceInr: 2499,
    trialPriceInr: 299,
    isVerified: true,
    createdAt: "2026-12-01T08:00:00.000Z",
  },
  {
    id: "tfn_seed_2",
    kitchenName: "Annapurna Mess & Dabba",
    ownerName: "Ramesh Tiwari",
    ownerPhone: "9800033344",
    city: "Sonbhadra",
    locality: "Robertsganj",
    mealType: "Balanced Veg + Roti/Dal/Sabzi",
    monthlyPriceInr: 2299,
    trialPriceInr: 249,
    isVerified: true,
    createdAt: "2026-12-02T08:00:00.000Z",
  },
];

const globalForTiffins = globalThis as unknown as {
  __sahithikanaTiffins?: TiffinListing[];
};

function getTiffinStore(): TiffinListing[] {
  if (!globalForTiffins.__sahithikanaTiffins) {
    globalForTiffins.__sahithikanaTiffins = [...DEFAULT_VERIFIED_TIFFINS];
  }
  return globalForTiffins.__sahithikanaTiffins;
}

export async function GET(req: NextRequest) {
  try {
    const cityFilter =
      req.nextUrl.searchParams.get("city")?.trim().toLowerCase() || "";
    const allItems = getTiffinStore();

    // Public/tenant listing view only exposes verified kitchens
    const verifiedOnly = allItems.filter((item) => item.isVerified === true);
    const filtered = cityFilter
      ? verifiedOnly.filter(
          (item) =>
            item.city.toLowerCase().includes(cityFilter) ||
            item.locality.toLowerCase().includes(cityFilter) ||
            item.kitchenName.toLowerCase().includes(cityFilter)
        )
      : verifiedOnly;

    return NextResponse.json({ tiffins: filtered }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/tiffins] Error:", err);
    return NextResponse.json(
      { error: "Failed to load tiffin kitchens." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentSessionUser();
    if (!user || !user.phone) {
      return NextResponse.json(
        { error: "Sign in required to create a tiffin listing." },
        { status: 401 }
      );
    }

    if (user.role !== "tiffin") {
      return NextResponse.json(
        {
          error:
            "Only Tiffin Service accounts can publish tiffin listings.",
        },
        { status: 403 }
      );
    }

    if (user.verificationStatus === "rejected_broker") {
      return NextResponse.json(
        {
          error:
            "Account flagged under anti-broker check. Listing creation is blocked.",
        },
        { status: 403 }
      );
    }

    if (user.verificationStatus !== "verified") {
      return NextResponse.json(
        {
          error:
            "Your kitchen is still pending verification. Complete anti-broker and kitchen proof verification first.",
        },
        { status: 403 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const kitchenName =
      typeof body.kitchenName === "string" && body.kitchenName.trim()
        ? body.kitchenName.trim().slice(0, 100)
        : (user.businessOrKitchenName || "").trim().slice(0, 100);
    const city =
      typeof body.city === "string" ? body.city.trim().slice(0, 60) : "";
    const locality =
      typeof body.locality === "string" ? body.locality.trim().slice(0, 80) : "";
    const mealType =
      typeof body.mealType === "string" && body.mealType.trim()
        ? body.mealType.trim().slice(0, 100)
        : "Homestyle Veg (Lunch + Dinner)";

    const rawMonthly = Number(body.monthlyPriceInr);
    const monthlyPriceInr =
      Number.isFinite(rawMonthly) && rawMonthly >= 500 && rawMonthly <= 20000
        ? Math.round(rawMonthly)
        : 2499;

    const rawTrial = Number(body.trialPriceInr);
    const trialPriceInr =
      Number.isFinite(rawTrial) && rawTrial >= 50 && rawTrial <= 3000
        ? Math.round(rawTrial)
        : 299;

    if (kitchenName.length < 2 || city.length < 2 || locality.length < 2) {
      return NextResponse.json(
        {
          error:
            "Provide kitchen name, city, and locality (at least 2 characters each).",
        },
        { status: 400 }
      );
    }

    // Never trust client-supplied isVerified; keep server-controlled
    const newListing: TiffinListing = {
      id: `tfn_${Date.now().toString(36)}`,
      kitchenName,
      ownerName: user.name,
      ownerPhone: user.phone,
      city,
      locality,
      mealType,
      monthlyPriceInr,
      trialPriceInr,
      isVerified: false,
      createdAt: new Date().toISOString(),
    };

    const store = getTiffinStore();
    store.unshift(newListing);

    return NextResponse.json(
      {
        tiffin: newListing,
        message:
          "Tiffin listing submitted. It stays marked unverified until final kitchen audit.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/tiffins] Error:", err);
    return NextResponse.json(
      { error: "Failed to create tiffin listing." },
      { status: 500 }
    );
  }
}