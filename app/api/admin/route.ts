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

    const [properties, tiffins, proofs] = await Promise.all([
      Property.find().sort({ createdAt: -1 }).limit(30).lean(),
      Tiffin.find().sort({ createdAt: -1 }).limit(30).lean(),
      SabootVault.find().sort({ lockedAt: -1 }).limit(30).lean(),
    ]);

    return NextResponse.json({ properties, tiffins, proofs });
  } catch (err) {
    console.error("[GET /api/admin] Error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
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