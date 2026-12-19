import crypto from "crypto";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { buildSafeRegex } from "@/lib/search";
import { verifySessionToken as verifyAdminSessionToken } from "@/lib/sessionSecurity";
import { getCurrentSessionUser, VerificationStatus } from "@/app/api/auth/route";
import Property from "@/models/Property";

type AllowedCreateRole = "owner" | "admin";

interface AuthorizedActor {
  role: AllowedCreateRole;
  userId?: string;
  isVerifiedOwner: boolean;
  verificationStatus?: VerificationStatus;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const CREATE_RATE_LIMIT_WINDOW_MS = 60_000;
const CREATE_RATE_LIMIT_MAX = 10;
const createRateMap = new Map<string, RateLimitEntry>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const firstIp = forwarded.split(",")[0]?.trim();
  if (firstIp) return firstIp;
  const realIp = (req.headers.get("x-real-ip") || "").trim();
  return realIp || "unknown-ip";
}

function checkCreateRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const current = createRateMap.get(key);

  if (!current || now >= current.resetAt) {
    createRateMap.set(key, {
      count: 1,
      resetAt: now + CREATE_RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (current.count >= CREATE_RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  current.count += 1;
  createRateMap.set(key, current);
  return { allowed: true, retryAfterSec: 0 };
}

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

async function resolveAuthorizedActor(req: Request): Promise<AuthorizedActor | null> {
  const adminSecret =
    (process.env.ADMIN_API_KEY || process.env.ADMIN_SESSION_SECRET || "").trim();
  const providedAdminKey = (req.headers.get("x-admin-key") || "").trim();

  if (adminSecret && providedAdminKey && safeEquals(providedAdminKey, adminSecret)) {
    return { role: "admin", isVerifiedOwner: true };
  }

  const sessionUser = await getCurrentSessionUser();
  if (sessionUser && sessionUser.role === "owner") {
    return {
      role: "owner",
      userId: sessionUser.userId,
      isVerifiedOwner: sessionUser.verificationStatus === "verified",
      verificationStatus: sessionUser.verificationStatus,
    };
  }

  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const parsedCookies = parseCookies(cookieHeader);
    const bearerHeader = req.headers.get("authorization") || "";
    const bearerToken = bearerHeader.replace(/^Bearer\s+/i, "").trim();
    const rawToken =
      (req.headers.get("x-sahithikana-session") || "").trim() ||
      (parsedCookies["sahithikana_session"] || "").trim() ||
      bearerToken;

    if (rawToken) {
      const adminSession = verifyAdminSessionToken(rawToken);
      if (adminSession && adminSession.role === "admin") {
        return { role: "admin", isVerifiedOwner: true };
      }
    }
  } catch {
    // Ignore non-admin session format errors
  }

  return null;
}

function boundedText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function parseBoundedNumber(
  val: unknown,
  fallback: number,
  min: number,
  max: number
): number | null {
  if (val === undefined || val === null || val === "") return fallback;
  const num = typeof val === "number" ? val : Number(String(val).trim());
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function GET(req: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const city = boundedText(searchParams.get("city"), 80);
    const propertyType = boundedText(searchParams.get("propertyType"), 40);
    const maxRentRaw = searchParams.get("maxRent");
    const maxRent = maxRentRaw ? Number(maxRentRaw) : NaN;
    const limitRaw = searchParams.get("limit");
    const parsedLimit = limitRaw ? Number(limitRaw) : 30;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(50, Math.floor(parsedLimit))
        : 30;

    const query: Record<string, unknown> = {};
    if (city) {
  const locationRegex = buildSafeRegex(city);
  query.$or = [{ city: locationRegex }, { locality: locationRegex }];
}
    if (propertyType && propertyType !== "all") {
      query.propertyType = propertyType;
    }
    const boosted = searchParams.get("boosted") === "true";
    const sort = boundedText(searchParams.get("sort"), 20);
    if (boosted) {
      query.isBoosted = true;
    }
    const budget = boundedText(searchParams.get("budget"), 20);
if (budget === "local") {
  query.rent = { $lt: 6000 };
} else if (budget === "plus") {
  query.rent = { $gte: 6000, $lt: 12000 };
} else if (budget === "select") {
  query.rent = { $gte: 12000 };
} else if (Number.isFinite(maxRent) && maxRent > 0 && maxRent <= 1_000_000) {
  query.rent = { $lte: maxRent };
}

    const sortSpec: Record<string, 1 | -1> =
      sort === "rent_asc"
        ? { rent: 1, isBoosted: -1, isVerified: -1, createdAt: -1 }
        : { isBoosted: -1, isVerified: -1, createdAt: -1 };

    const properties = await Property.find(query)
      .select("-ownerPhone -phone")
      .sort(sortSpec)
      .limit(limit)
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
    const ip = getClientIp(req);
    const rate = checkCreateRateLimit(`create-prop:${ip}`);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many listing requests. Please wait ${rate.retryAfterSec} seconds and try again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    await connectDB();

    const actor = await resolveAuthorizedActor(req);
    if (!actor || !actor.isVerifiedOwner) {
      const errorMessage =
        actor?.role === "owner" && actor.verificationStatus === "rejected_broker"
          ? "Unauthorized: This account was flagged during anti-broker review and cannot publish listings."
          : actor?.role === "owner"
          ? "Unauthorized: Your Owner account is awaiting Admin verification. Once approved, room publishing will unlock."
          : "Unauthorized: Only verified Owner or Admin accounts can create property listings.";

      return NextResponse.json({ error: errorMessage }, { status: 403 });
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return NextResponse.json(
        { error: "Request body must be a valid JSON object." },
        { status: 400 }
      );
    }

    const body = rawBody as Record<string, unknown>;

    const title = boundedText(body.title, 140);
    const city = boundedText(body.city, 80);
    const ownerName = boundedText(body.ownerName ?? body.providerName, 100);

    const rent = parseBoundedNumber(
      body.rent ?? body.monthlyRent,
      NaN,
      1,
      500_000
    );

    if (!title || title.length < 2 || !city || !ownerName || rent === null) {
      return NextResponse.json(
        {
          error:
            "Title (min 2 chars), city, ownerName, and valid monthly rent (1 to 500,000) are required.",
        },
        { status: 400 }
      );
    }

    const securityDeposit = parseBoundedNumber(body.securityDeposit, 0, 0, 1_000_000);
    const electricityRatePerUnit = parseBoundedNumber(
      body.electricityRatePerUnit,
      8,
      0,
      100
    );
    const coolerAcCharge = parseBoundedNumber(body.coolerAcCharge, 0, 0, 100_000);
    const waterCharge = parseBoundedNumber(body.waterCharge, 0, 0, 50_000);
    const maintenanceCharge = parseBoundedNumber(body.maintenanceCharge, 0, 0, 50_000);
    const tiffinAvailable = Boolean(body.tiffinAvailable);
    const rawTiffinCost = parseBoundedNumber(body.tiffinMonthlyCost, 0, 0, 50_000);

    if (
      securityDeposit === null ||
      electricityRatePerUnit === null ||
      coolerAcCharge === null ||
      waterCharge === null ||
      maintenanceCharge === null ||
      rawTiffinCost === null
    ) {
      return NextResponse.json(
        { error: "One or more rent or utility charge values are out of range." },
        { status: 400 }
      );
    }

    const amenities = Array.isArray(body.amenities)
      ? body.amenities
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim().slice(0, 40))
          .filter((item) => item.length > 0)
          .slice(0, 25)
      : [];

    const rawPhone = boundedText(body.ownerPhone ?? body.phone, 20).replace(/\D/g, "");
    const ownerPhone = rawPhone.slice(0, 15);
    const phone = boundedText(body.phone, 20).replace(/\D/g, "").slice(0, 15) || ownerPhone;

    const tiffinMonthlyCost = tiffinAvailable ? rawTiffinCost : 0;

    const rawGeo =
      body.geoLocation && typeof body.geoLocation === "object"
        ? (body.geoLocation as Record<string, unknown>)
        : null;
    const geoLat = rawGeo && typeof rawGeo.lat === "number" ? rawGeo.lat : NaN;
    const geoLng = rawGeo && typeof rawGeo.lng === "number" ? rawGeo.lng : NaN;
    const geoLocation =
      Number.isFinite(geoLat) &&
      Number.isFinite(geoLng) &&
      geoLat >= -90 &&
      geoLat <= 90 &&
      geoLng >= -180 &&
      geoLng <= 180
        ? {
            lat: geoLat,
            lng: geoLng,
            capturedAt:
              typeof rawGeo?.capturedAt === "string" && rawGeo.capturedAt.trim()
                ? rawGeo.capturedAt.trim().slice(0, 40)
                : new Date().toISOString(),
          }
        : undefined;

    const rawCaptureMode = boundedText(body.videoCaptureMode, 20);
    const videoCaptureMode: "live_camera" | "gallery" =
      rawCaptureMode === "live_camera" ? "live_camera" : "gallery";

    if ((rawCaptureMode === "live_camera" || rawCaptureMode === "gallery") && !geoLocation) {
      return NextResponse.json(
        { error: "GPS location lock is required before publishing a room listing." },
        { status: 400 }
      );
    }

    const rawVideoHash = boundedText(body.videoHash, 128).toLowerCase();
    const videoHash = /^[a-f0-9]{64}$/.test(rawVideoHash) ? rawVideoHash : "";
    if (videoHash) {
      const duplicateVideo = await Property.findOne({ videoHash }).select("_id").lean();
      if (duplicateVideo) {
        return NextResponse.json(
          {
            error:
              "Anti-Broker Guard: This exact room video has already been used on another listing. Please record a fresh live walkthrough.",
          },
          { status: 409 }
        );
      }
    }

    const validOwnerId =
      actor.userId && mongoose.Types.ObjectId.isValid(actor.userId)
        ? actor.userId
        : undefined;

    const propertyDoc: Record<string, unknown> = {
      title,
      description: boundedText(body.description, 1500),
      propertyType: boundedText(body.propertyType, 40) || "single_room",
      city,
      locality: boundedText(body.locality, 100),
      address: boundedText(body.address, 240),
      rent,
      securityDeposit,
      electricityRatePerUnit,
      coolerAcCharge,
      waterCharge,
      maintenanceCharge,
      tiffinAvailable,
      tiffinMonthlyCost,
      ownerName,
      ownerPhone,
      phone,
      ...(validOwnerId ? { ownerId: validOwnerId } : {}),
      videoUrl: boundedText(body.videoUrl, 600),
      videoPublicId: boundedText(body.videoPublicId, 240),
      videoCaptureMode,
      ...(videoHash ? { videoHash } : {}),
      ...(geoLocation ? { geoLocation } : {}),
      amenities,
      genderPreference: boundedText(body.genderPreference, 20) || "any",
      furnishing: boundedText(body.furnishing, 30) || "unfurnished",
      isVerified:
        rawCaptureMode === "gallery"
          ? false
          : Boolean(actor.isVerifiedOwner),
      isBoosted: false,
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