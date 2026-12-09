import { NextResponse } from "next/server";
import * as dbMod from "@/lib/mongodb";
import Property from "@/models/Property";

const connectDB = (dbMod as Record<string, unknown>).default as () => Promise<unknown> ||
  ((dbMod as Record<string, unknown>).connectDB as () => Promise<unknown>);

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    await connectDB();
    const property = await Property.findById(id).lean();
    if (!property) return NextResponse.json({ error: "Property not found." }, { status: 404 });
    return NextResponse.json({ property });
  } catch {
    return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
  }
}
