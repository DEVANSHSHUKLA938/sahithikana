import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Property from "@/models/Property";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid property ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const property = await Property.findById(id).select("-ownerPhone -phone").lean();
    if (!property) {
      return NextResponse.json(
        { error: "Property not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ property });
  } catch (err) {
    console.error("[GET /api/properties/[id]] Error:", err);
    return NextResponse.json(
      { error: "Failed to load property details." },
      { status: 500 }
    );
  }
}