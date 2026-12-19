import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { verifySessionToken } from "@/lib/sessionSecurity";
import { destroyCloudinaryAsset } from "@/lib/mediaLifecycle";
import Property from "@/models/Property";
import Tiffin from "@/models/Tiffin";
import SabootVault from "@/models/SabootVault";
import User, { UserVerificationStatus } from "@/models/User";

const ALLOWED_VERIFICATION_STATUSES: UserVerificationStatus[] = [
  "pending_verification",
  "verified",
  "rejected_broker",
];

const SAFE_USER_FIELDS =
  "_id name phone role verificationStatus isVerified nonBrokerDeclared verificationProof businessOrKitchenName serviceArea createdAt updatedAt";

interface SafeAdminUserDoc {
  _id: unknown;
  name?: string;
  phone?: string;
  role?: string;
  verificationStatus?: string;
  isVerified?: boolean;
  nonBrokerDeclared?: boolean;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

function isTimingSafeEqualSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || a.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

async function isAuthorizedAdmin(req: Request): Promise<boolean> {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  const providedKey = req.headers.get("x-admin-key")?.trim();
  if (configuredKey && providedKey && isTimingSafeEqualSecret(providedKey, configuredKey)) {
    return true;
  }

  try {
    const cookieStore = await cookies();
    const bearerHeader = req.headers.get("authorization");
    const bearerToken = bearerHeader?.replace(/^Bearer\s+/i, "").trim();
    const token = cookieStore.get("sahithikana_session")?.value || bearerToken;

    const session = verifySessionToken(token);
    if (session && session.role === "admin") {
      return true;
    }
  } catch (error) {
    console.error("[isAuthorizedAdmin] Session check failed:", error);
    return false;
  }

  return false;
}

function formatAdminUser(doc: SafeAdminUserDoc) {
  const rawStatus = doc.verificationStatus;
  const verificationStatus: UserVerificationStatus =
    rawStatus === "verified" ||
    rawStatus === "rejected_broker" ||
    rawStatus === "pending_verification"
      ? rawStatus
      : doc.isVerified
      ? "verified"
      : "pending_verification";

  return {
    _id: String(doc._id ?? ""),
    name: doc.name || "Unknown",
    phone: doc.phone || "",
    role: doc.role || "owner",
    verificationStatus,
    isVerified: verificationStatus === "verified",
    nonBrokerDeclared: Boolean(doc.nonBrokerDeclared),
    verificationProof: doc.verificationProof || "",
    businessOrKitchenName: doc.businessOrKitchenName || "",
    serviceArea: doc.serviceArea || "",
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}

export async function GET(req: Request) {
  try {
    const allowed = await isAuthorizedAdmin(req);
    if (!allowed) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required." },
        { status: 403 }
      );
    }

    await connectDB();

    const [properties, tiffins, proofs, rawUsers] = await Promise.all([
      Property.find().sort({ createdAt: -1 }).limit(30).lean(),
      Tiffin.find().sort({ createdAt: -1 }).limit(30).lean(),
      SabootVault.find().sort({ lockedAt: -1 }).limit(30).lean(),
      User.find({ role: { $in: ["owner", "tiffin"] } })
        .select(SAFE_USER_FIELDS)
        .sort({ updatedAt: -1 })
        .limit(50)
        .lean<SafeAdminUserDoc[]>(),
    ]);

    const users = rawUsers.map(formatAdminUser);

    return NextResponse.json({ properties, tiffins, proofs, users });
  } catch (err) {
    console.error("[GET /api/admin] Error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const allowed = await isAuthorizedAdmin(req);
    if (!allowed) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required." },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = (await req.json()) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          { error: "Request body must be a valid JSON object." },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    if (typeof body.propertyId === "string" && body.propertyId.trim()) {
      const propertyId = body.propertyId.trim();
      if (!/^[a-fA-F0-9]{24}$/.test(propertyId)) {
        return NextResponse.json(
          { error: "Valid propertyId is required." },
          { status: 400 }
        );
      }
      const propertyUpdates: Record<string, boolean> = {};
      if (typeof body.isBoosted === "boolean") {
        propertyUpdates.isBoosted = body.isBoosted;
      }
      if (typeof body.isVerified === "boolean") {
        propertyUpdates.isVerified = body.isVerified;
      }
      if (Object.keys(propertyUpdates).length === 0) {
        return NextResponse.json(
          { error: "isBoosted or isVerified boolean is required." },
          { status: 400 }
        );
      }
      await connectDB();
      const updatedProperty = await Property.findByIdAndUpdate(
        propertyId,
        { $set: propertyUpdates },
        { new: true }
      ).lean();
      if (!updatedProperty) {
        return NextResponse.json(
          { error: "Property not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        property: updatedProperty,
      });
    }

    const userId =
      typeof body.userId === "string"
        ? body.userId.trim()
        : typeof body.id === "string"
        ? body.id.trim()
        : "";
    const statusInput =
      typeof body.verificationStatus === "string"
        ? body.verificationStatus.trim()
        : typeof body.status === "string"
        ? body.status.trim()
        : "";

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: "Valid userId is required." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_VERIFICATION_STATUSES.includes(
        statusInput as UserVerificationStatus
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid verificationStatus. Use 'verified', 'rejected_broker', or 'pending_verification'.",
        },
        { status: 400 }
      );
    }

    const nextStatus = statusInput as UserVerificationStatus;

    await connectDB();

    const updated = await User.findOneAndUpdate(
      { _id: userId, role: { $in: ["owner", "tiffin"] } },
      {
        $set: {
          verificationStatus: nextStatus,
          isVerified: nextStatus === "verified",
        },
      },
      { new: true, runValidators: true }
    )
      .select(SAFE_USER_FIELDS)
      .lean<SafeAdminUserDoc | null>();

    if (!updated) {
      return NextResponse.json(
        { error: "Owner or Tiffin account not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      user: formatAdminUser(updated),
    });
  } catch (err) {
    console.error("[PATCH /api/admin] Error:", err);
    return NextResponse.json(
      { error: "Failed to update verification status." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const allowed = await isAuthorizedAdmin(req);
    if (!allowed) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    let type = searchParams.get("type")?.trim().toLowerCase() || "";
    let id = searchParams.get("id")?.trim() || "";

    if (!type || !id) {
      try {
        const body = (await req.json()) as Record<string, unknown> | null;
        if (!type && typeof body?.type === "string") {
          type = body.type.trim().toLowerCase();
        }
        if (!id && typeof body?.id === "string") {
          id = body.id.trim();
        }
      } catch {
        // Ignore empty or non-JSON body when query params are absent
      }
    }

    if (!type || !id) {
      return NextResponse.json(
        { error: "Missing required query params: type and id." },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid record ID format." },
        { status: 400 }
      );
    }

    await connectDB();

    if (type === "property") {
      const deleted = await Property.findByIdAndDelete(id).lean<{
        videoUrl?: string;
        videoPublicId?: string;
      } | null>();
      if (!deleted) {
        return NextResponse.json({ error: "Property not found." }, { status: 404 });
      }
      const mediaRef = deleted.videoPublicId || deleted.videoUrl;
      if (mediaRef) {
        await destroyCloudinaryAsset(mediaRef, "video").catch((err) => {
          console.error("[DELETE /api/admin] Property Cloudinary cleanup failed:", err);
        });
      }
    } else if (type === "tiffin") {
      const deleted = await Tiffin.findByIdAndDelete(id).lean<{
        videoUrl?: string;
        videoPublicId?: string;
      } | null>();
      if (!deleted) {
        return NextResponse.json({ error: "Tiffin service not found." }, { status: 404 });
      }
      const mediaRef = deleted.videoPublicId || deleted.videoUrl;
      if (mediaRef) {
        await destroyCloudinaryAsset(mediaRef, "video").catch((err) => {
          console.error("[DELETE /api/admin] Tiffin Cloudinary cleanup failed:", err);
        });
      }
    } else {
      return NextResponse.json(
        { error: "Invalid type. Use 'property' or 'tiffin'." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("[DELETE /api/admin] Error:", err);
    return NextResponse.json(
      { error: "Failed to delete record." },
      { status: 500 }
    );
  }
}