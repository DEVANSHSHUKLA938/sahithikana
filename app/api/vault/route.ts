import { NextResponse } from "next/server";
import * as dbMod from "@/lib/mongodb";
import SabootVault from "@/models/SabootVault";

const connectDB = (dbMod as Record<string, unknown>).default as () => Promise<unknown> ||
  ((dbMod as Record<string, unknown>).connectDB as () => Promise<unknown>);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantPhone = searchParams.get("tenantPhone")?.trim();

    await connectDB();
    const filter = tenantPhone ? { tenantPhone } : {};
    const proofs = await SabootVault.find(filter).sort({ lockedAt: -1 }).limit(30).lean();

    return NextResponse.json({ proofs });
  } catch (error) {
    console.error("Vault GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch Saboot Vault records." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const tenantName = String(body.tenantName || "").trim();
    const tenantPhone = String(body.tenantPhone || "").trim();
    const propertyTitle = String(body.propertyTitle || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();

    if (!tenantName || !tenantPhone || !propertyTitle || !videoUrl) {
      return NextResponse.json(
        { error: "Tenant name, phone, room title, and move-in video are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const proof = await SabootVault.create({
      tenantName,
      tenantPhone,
      propertyTitle,
      videoUrl,
      videoPublicId: body.videoPublicId ? String(body.videoPublicId) : undefined,
      notes: body.notes ? String(body.notes).trim() : undefined,
      geoLocation: body.geoLocation || undefined,
      lockedAt: new Date(),
    });

    return NextResponse.json({ proof }, { status: 201 });
  } catch (error) {
    console.error("Vault POST Error:", error);
    return NextResponse.json({ error: "Failed to lock move-in proof." }, { status: 500 });
  }
}
