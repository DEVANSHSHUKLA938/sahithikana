import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import * as dbMod from "@/lib/mongodb";
import User from "@/models/User";

const connectDB = (dbMod as Record<string, unknown>).default as () => Promise<unknown> ||
  ((dbMod as Record<string, unknown>).connectDB as () => Promise<unknown>);

const COOKIE_NAME = "sahithikana_session";

function getSecret() {
  return process.env.CLOUDINARY_API_SECRET || process.env.MONGODB_URI || "sahithikana_dev_secret";
}

function signPayload(payload: Record<string, unknown>) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return data + "." + sig;
}

function verifyToken(token: string) {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ user: null });
    }
    const decoded = verifyToken(token);
    if (!decoded?.userId) {
      return NextResponse.json({ user: null });
    }
    await connectDB();
    const user = await User.findById(decoded.userId).lean();
    return NextResponse.json({ user: user || null });
  } catch (error) {
    console.error("Auth GET Error:", error);
    return NextResponse.json({ user: null });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").replace(/s+/g, "");
    const role = body.role === "owner" ? "owner" : "tenant";
    const parentPhone = body.parentPhone ? String(body.parentPhone).replace(/s+/g, "") : undefined;
    const preferredLang = ["en", "hi", "ta", "te", "kn", "mr", "bn"].includes(body.preferredLang)
      ? body.preferredLang
      : "hi";

    if (!name || phone.length < 10) {
      return NextResponse.json(
        { error: "Valid name and 10-digit phone number are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOneAndUpdate(
      { phone },
      { name, phone, role, ...(parentPhone ? { parentPhone } : {}), preferredLang },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    const token = signPayload({
      userId: String(user._id),
      phone: user.phone,
      role: user.role,
    });

    const res = NextResponse.json({ user }, { status: 200 });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    console.error("Auth POST Error:", error);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
