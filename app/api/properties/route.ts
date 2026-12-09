import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { buildSafeRegex } from "@/lib/search";
import Property from "@/models/Property";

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

  const adminSecret =
    (process.env.ADMIN_API_KEY || process.env.ADMIN_SESSION_SECRET || "").trim();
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

    const authorizedRole = resolveAuthorizedRole(req, body);
    if (!authorizedRole) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Only Owner or Admin role can create property listings.",
        },
        { status: 403 }
      );
    }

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
      ? body.amenities.filter(
          (item): item is string => typeof item === "string" && item.trim().length > 0
        )
      : [];

    const ownerPhone =
      typeof body.ownerPhone === "string"
        ? body.ownerPhone.trim()
        : typeof body.phone === "string"
          ? body.phone.trim()
          : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : ownerPhone;

    const tiffinAvailable = Boolean(body.tiffinAvailable);
    const tiffinMonthlyCost = tiffinAvailable
      ? toNonNegativeNumber(body.tiffinMonthlyCost, 0)
      : 0;

    const propertyDoc: Record<string, unknown> = {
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
      tiffinAvailable,
      tiffinMonthlyCost,
      ownerName,
      ownerPhone,
      phone,
      videoUrl: typeof body.videoUrl === "string" ? body.videoUrl.trim() : "",
      videoPublicId:
        typeof body.videoPublicId === "string" ? body.videoPublicId.trim() : "",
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
    };

    const created = (await Property.create(propertyDoc)) as unknown as {
      _id?: unknown;
    };
    const createdId = created && created._id ? String(created._id) : "";

    return NextResponse.json(
      { ok: true, id: createdId, property: created },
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