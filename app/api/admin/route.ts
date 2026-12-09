import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import * as dbMod from "@/lib/mongodb";
import { verifySessionToken } from "@/lib/sessionSecurity";
import { destroyCloudinaryAsset } from "@/lib/mediaLifecycle";
import Property from "@/models/Property";
import Tiffin from "@/models/Tiffin";
import SabootVault from "@/models/SabootVault";

async function ensureDb(): Promise<void> {
  const mod = dbMod as Record<string, unknown>;
  const fn = (mod.default || mod.connectDB || mod.connectToDatabase) as
    | (() => Promise<unknown>)
    | undefined;
  if (typeof fn === "function") {
    await fn();
    return;
  }
  if (mongoose.connection.readyState === 0 && process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
  }
}

async function isAuthorizedAdmin(req: Request): Promise<boolean> {
  const configuredKey = process.env.ADMIN_API_KEY;
  const providedKey = req.headers.get("x-admin-key");
  if (configuredKey && providedKey && providedKey === configuredKey) {
    return true;
  }

  try {
    const cookieStore = await cookies();
    const token =
      cookieStore.get("sahithikana_session")?.value ||
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    const session = verifySessionToken(token);
    if (session && session.role === "admin") {
      return true;
    }
  } catch {
    return false;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    !configuredKey &&
    req.headers.get("x-user-role") === "admin"
  ) {
    return true;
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

    await ensureDb();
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
    const type = searchParams.get("type");
    const id = searchParams.get("id");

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

    await ensureDb();

    if (type === "property") {
      const deleted = await Property.findByIdAndDelete(id).lean<{
        videoUrl?: string;
      } | null>();
      if (!deleted) {
        return NextResponse.json({ error: "Property not found." }, { status: 404 });
      }
      if (deleted.videoUrl) {
        await destroyCloudinaryAsset(deleted.videoUrl, "video").catch((err) => {
          console.error("[DELETE /api/admin] Cloudinary cleanup failed:", err);
        });
      }
    } else if (type === "tiffin") {
      const deleted = await Tiffin.findByIdAndDelete(id).lean<{
        videoUrl?: string;
      } | null>();
      if (!deleted) {
        return NextResponse.json({ error: "Tiffin service not found." }, { status: 404 });
      }
      if (deleted.videoUrl) {
        await destroyCloudinaryAsset(deleted.videoUrl, "video").catch((err) => {
          console.error("[DELETE /api/admin] Cloudinary cleanup failed:", err);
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
