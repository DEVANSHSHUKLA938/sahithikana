import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export type UserRole = "tenant" | "owner" | "tiffin";
export type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

export interface SessionPayload {
  userId?: string;
  name: string;
  phone: string;
  role: UserRole;
  parentPhone?: string;
  preferredLang?: string;
  nonBrokerDeclared: boolean;
  verificationStatus: VerificationStatus;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
  updatedAt: string;
}

interface LeanUserDoc {
  _id: unknown;
  name?: string;
  phone?: string;
  role?: string;
  parentPhone?: string;
  preferredLang?: string;
  isVerified?: boolean;
  nonBrokerDeclared?: boolean;
  verificationStatus?: string;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
}

const SESSION_COOKIE_NAME = "sahithikana_session";
const VALID_ROLES: UserRole[] = ["tenant", "owner", "tiffin"];
const VALID_LANGS = ["en", "hi", "mr", "bn", "ta", "te", "kn"];
const DEV_FALLBACK_SECRET = "sahithikana-local-dev-secret-only";

function getSessionSecret(): string {
  const configured =
    process.env.AUTH_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing AUTH_SESSION_SECRET in production.");
  }
  return DEV_FALLBACK_SECRET;
}

function signPayload(base64Payload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(base64Payload)
    .digest("base64url");
}

function encodeSession(payload: SessionPayload): string {
  const raw = JSON.stringify(payload);
  const encoded = Buffer.from(raw, "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

function normalizeVerificationStatus(
  rawStatus: unknown,
  isVerifiedFlag?: boolean,
  role?: UserRole
): VerificationStatus {
  if (
    rawStatus === "verified" ||
    rawStatus === "rejected_broker" ||
    rawStatus === "pending_verification"
  ) {
    return rawStatus;
  }
  if (isVerifiedFlag === true || role === "tenant") {
    return "verified";
  }
  return "pending_verification";
}

function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = signPayload(encoded);
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (!parsed.phone || !parsed.role) return null;
    const cleanPhone = String(parsed.phone).replace(/\D/g, "").slice(0, 10);
    if (cleanPhone.length !== 10) return null;

    const role: UserRole = VALID_ROLES.includes(parsed.role as UserRole)
      ? (parsed.role as UserRole)
      : "tenant";

    const verificationStatus = normalizeVerificationStatus(
      parsed.verificationStatus,
      undefined,
      role
    );

    return {
      userId:
        typeof parsed.userId === "string" && parsed.userId.trim()
          ? parsed.userId.trim()
          : undefined,
      name:
        typeof parsed.name === "string" && parsed.name.trim()
          ? parsed.name.trim().slice(0, 80)
          : "User",
      phone: cleanPhone,
      role,
      parentPhone:
        typeof parsed.parentPhone === "string"
          ? parsed.parentPhone.replace(/\D/g, "").slice(0, 10)
          : "",
      preferredLang:
        typeof parsed.preferredLang === "string" &&
        VALID_LANGS.includes(parsed.preferredLang)
          ? parsed.preferredLang
          : "en",
      nonBrokerDeclared:
        role === "tenant" ? true : Boolean(parsed.nonBrokerDeclared),
      verificationStatus,
      verificationProof:
        typeof parsed.verificationProof === "string"
          ? parsed.verificationProof.trim().slice(0, 160)
          : "",
      businessOrKitchenName:
        typeof parsed.businessOrKitchenName === "string"
          ? parsed.businessOrKitchenName.trim().slice(0, 120)
          : "",
      serviceArea:
        typeof parsed.serviceArea === "string"
          ? parsed.serviceArea.trim().slice(0, 120)
          : "",
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function getCurrentSessionUser(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const decoded = decodeSession(rawToken);
    if (!decoded) return null;

    try {
      await connectDB();

      let dbUser: LeanUserDoc | null = null;
      if (decoded.userId && mongoose.Types.ObjectId.isValid(decoded.userId)) {
        dbUser = await User.findById(decoded.userId).lean<LeanUserDoc | null>();
      }
      if (!dbUser) {
        dbUser = await User.findOne({ phone: decoded.phone }).lean<LeanUserDoc | null>();
      }

      if (dbUser) {
        const dbStatus = normalizeVerificationStatus(
          dbUser.verificationStatus,
          dbUser.isVerified,
          decoded.role
        );

        const effectiveStatus: VerificationStatus =
          decoded.role === "tenant" ? "verified" : dbStatus;

        return {
          ...decoded,
          userId: String(dbUser._id),
          name:
            typeof dbUser.name === "string" && dbUser.name.trim()
              ? dbUser.name.trim()
              : decoded.name,
          verificationStatus: effectiveStatus,
          nonBrokerDeclared:
            decoded.role === "tenant"
              ? true
              : typeof dbUser.nonBrokerDeclared === "boolean"
              ? dbUser.nonBrokerDeclared
              : decoded.nonBrokerDeclared,
          verificationProof:
            typeof dbUser.verificationProof === "string" &&
            dbUser.verificationProof.trim()
              ? dbUser.verificationProof.trim()
              : decoded.verificationProof,
          businessOrKitchenName:
            typeof dbUser.businessOrKitchenName === "string" &&
            dbUser.businessOrKitchenName.trim()
              ? dbUser.businessOrKitchenName.trim()
              : decoded.businessOrKitchenName,
          serviceArea:
            typeof dbUser.serviceArea === "string" && dbUser.serviceArea.trim()
              ? dbUser.serviceArea.trim()
              : decoded.serviceArea,
        };
      }
    } catch (dbErr) {
      console.error("[getCurrentSessionUser] DB sync fallback:", dbErr);
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getCurrentSessionUser();
    return NextResponse.json(
      { user: user || null },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    console.error("[GET /api/auth] Error:", err);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;

    const rawName = typeof body.name === "string" ? body.name.trim() : "";
    const rawPhone =
      typeof body.phone === "string" || typeof body.phone === "number"
        ? String(body.phone).replace(/\D/g, "").slice(0, 10)
        : "";
    const rawRole = typeof body.role === "string" ? body.role.trim() : "tenant";
    const rawParentPhone =
      typeof body.parentPhone === "string"
        ? body.parentPhone.replace(/\D/g, "").slice(0, 10)
        : "";
    const rawLang =
      typeof body.preferredLang === "string" ? body.preferredLang.trim() : "en";
    const nonBrokerDeclared = Boolean(body.nonBrokerDeclared);
    const verificationProof =
      typeof body.verificationProof === "string"
        ? body.verificationProof.trim()
        : "";
    const businessOrKitchenName =
      typeof body.businessOrKitchenName === "string"
        ? body.businessOrKitchenName.trim()
        : "";
    const serviceArea =
      typeof body.serviceArea === "string" ? body.serviceArea.trim() : "";

    if (rawName.length < 2 || rawName.length > 80) {
      return NextResponse.json(
        { error: "Full name must be between 2 and 80 characters." },
        { status: 400 }
      );
    }

    if (rawPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(rawRole as UserRole)) {
      return NextResponse.json(
        { error: "Choose a valid role: tenant, owner, or tiffin." },
        { status: 400 }
      );
    }

    const role = rawRole as UserRole;
    await connectDB();

    const existingDbUser = await User.findOne({ phone: rawPhone }).lean<LeanUserDoc | null>();
    const existingSession = await getCurrentSessionUser();

    let verificationStatus: VerificationStatus = "pending_verification";

    if (role === "tenant") {
      verificationStatus = "verified";
    } else {
      if (!nonBrokerDeclared) {
        return NextResponse.json(
          {
            error:
              "Anti-broker declaration is required for Property Owner and Tiffin Service accounts.",
          },
          { status: 400 }
        );
      }

      if (businessOrKitchenName.length < 2 || serviceArea.length < 2) {
        return NextResponse.json(
          {
            error:
              role === "owner"
                ? "Enter your property or building name and locality/city."
                : "Enter your kitchen name and meal delivery locality/city.",
          },
          { status: 400 }
        );
      }

      if (verificationProof.length < 4) {
        return NextResponse.json(
          {
            error:
              "Enter a valid ownership/ID or kitchen hygiene/FSSAI/address proof reference.",
          },
          { status: 400 }
        );
      }

      const isRejectedInDb =
        existingDbUser?.verificationStatus === "rejected_broker";
      const isRejectedInSession =
        existingSession &&
        existingSession.phone === rawPhone &&
        existingSession.role === role &&
        existingSession.verificationStatus === "rejected_broker";

      if (isRejectedInDb || isRejectedInSession) {
        return NextResponse.json(
          {
            error:
              "This account was flagged during anti-broker review and cannot be reactivated here.",
          },
          { status: 403 }
        );
      }

      const dbStatus = existingDbUser
        ? normalizeVerificationStatus(
            existingDbUser.verificationStatus,
            existingDbUser.isVerified,
            role
          )
        : null;

      const sameProofVerifiedInDb =
        Boolean(existingDbUser) &&
        existingDbUser?.role === role &&
        dbStatus === "verified" &&
        (existingDbUser?.businessOrKitchenName || "") === businessOrKitchenName &&
        (existingDbUser?.verificationProof || "") === verificationProof;

      const sameProofVerifiedInSession =
        Boolean(existingSession) &&
        existingSession?.phone === rawPhone &&
        existingSession?.role === role &&
        existingSession?.verificationStatus === "verified" &&
        existingSession?.businessOrKitchenName === businessOrKitchenName &&
        existingSession?.verificationProof === verificationProof;

      if (sameProofVerifiedInDb || sameProofVerifiedInSession) {
        verificationStatus = "verified";
      } else {
        verificationStatus = "pending_verification";
      }
    }

    const preferredLang = VALID_LANGS.includes(rawLang) ? rawLang : "en";

    const savedUser = await User.findOneAndUpdate(
      { phone: rawPhone },
      {
        $set: {
          name: rawName,
          phone: rawPhone,
          role,
          parentPhone: rawParentPhone,
          preferredLang,
          nonBrokerDeclared: role === "tenant" ? true : nonBrokerDeclared,
          verificationStatus,
          isVerified: verificationStatus === "verified",
          verificationProof: role === "tenant" ? "" : verificationProof,
          businessOrKitchenName: role === "tenant" ? "" : businessOrKitchenName,
          serviceArea: role === "tenant" ? "" : serviceArea,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).lean<{ _id: unknown } | null>();

    const sessionPayload: SessionPayload = {
      userId: savedUser?._id ? String(savedUser._id) : undefined,
      name: rawName,
      phone: rawPhone,
      role,
      parentPhone: rawParentPhone,
      preferredLang,
      nonBrokerDeclared: role === "tenant" ? true : nonBrokerDeclared,
      verificationStatus,
      verificationProof: role === "tenant" ? "" : verificationProof,
      businessOrKitchenName: role === "tenant" ? "" : businessOrKitchenName,
      serviceArea: role === "tenant" ? "" : serviceArea,
      updatedAt: new Date().toISOString(),
    };

    const token = encodeSession(sessionPayload);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return NextResponse.json({ user: sessionPayload }, { status: 200 });
  } catch (err) {
    console.error("[POST /api/auth] Error:", err);
    return NextResponse.json(
      { error: "Unable to complete sign-in right now." },
      { status: 500 }
    );
  }
}