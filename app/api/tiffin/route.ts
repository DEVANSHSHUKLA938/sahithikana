import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { buildSafeRegex } from "@/lib/search";
import Tiffin from "@/models/Tiffin";

type AllowedCreateRole = "owner" | "admin";

function safeEquals(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function verifySessionToken(token: string, secret: string): string | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");

  if (!safeEquals(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { role?: unknown; exp?: unknown };
    if (typeof decoded.exp === "number" && Date.now() > decoded.exp) {
      return null;
    }
    if (typeof decoded.role === "string") {
      return decoded.role.trim().toLowerCase();
    }
    return null;
  } catch {
    return null;
  }
}

function resolveAuthorizedRole(
  req: Request,
  body: Record<string, unknown>
): AllowedCreateRole | null {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = parseCookies(cookieHeader);

  const adminSecret = (
    process.env.ADMIN_API_KEY ||
    process.env.ADMIN_SESSION_SECRET ||
    ""
  ).trim();
  const providedAdminKey = (req.headers.get("x-admin-key") || "").trim();

  if (adminSecret && providedAdminKey && safeEquals(providedAdminKey, adminSecret)) {
    return "admin";
  }

  const sessionSecret = (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_API_KEY ||
    ""
  ).trim();

  const rawSession =
    (req.headers.get("x-sahithikana-session") || "").trim() ||
    (cookies["sahithikana_session"] || "").trim();

  if (rawSession && sessionSecret) {
    const verified = verifySessionToken(rawSession, sessionSecret);
    if (verified === "owner" || verified === "admin") {
      return verified;
    }
  }

  const headerRole = (req.headers.get("x-sahithikana-role") || "")
    .trim()
    .toLowerCase();
  const cookieRole = (cookies["sahithikana_role"] || "").trim().toLowerCase();
  const bodyRole =
    typeof body.actorRole === "string"
      ? body.actorRole.trim().toLowerCase()
      : typeof body.role === "string"
        ? body.role.trim().toLowerCase()
        : "";

  const candidateRole = headerRole || cookieRole || bodyRole;
  if (candidateRole === "owner" || candidateRole === "admin") {
    return candidateRole;
  }

  return null;
}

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

    const authorizedRole = resolveAuthorizedRole(req, body);
    if (!authorizedRole) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Only Owner or Admin role can create tiffin listings.",
        },
        { status: 403 }
      );
    }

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
    const menuSample =
      typeof body.menuSample === "string" && body.menuSample.trim()
        ? body.menuSample.trim()
        : description;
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
    const liveVideoUrl =
      typeof body.liveVideoUrl === "string" && body.liveVideoUrl.trim()
        ? body.liveVideoUrl.trim()
        : videoUrl;

    const parsedTrial = Number(body.trialPrice3Days);
    const trialPrice3Days =
      Number.isFinite(parsedTrial) && parsedTrial >= 0 ? parsedTrial : 150;

    const tiffinDoc: Record<string, unknown> = {
      title,
      description,
      kitchenName,
      city,
      locality,
      pricePerMonth: rawPrice,
      monthlyPrice: rawPrice,
      trialPrice3Days,
      menuSample,
      mealType,
      dietary,
      providerName,
      providerPhone,
      phone,
      videoUrl,
      videoPublicId,
      liveVideoUrl,
      isVerified: false,
    };

    const created = (await Tiffin.create(tiffinDoc)) as unknown as {
      _id?: unknown;
    };
    const createdId = created && created._id ? String(created._id) : "";

    return NextResponse.json(
      { ok: true, id: createdId, tiffin: created },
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