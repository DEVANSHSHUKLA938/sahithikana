import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";

export type UserRole = "tenant" | "owner" | "tiffin";
export type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

export interface SessionPayload {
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

const SESSION_COOKIE_NAME = "sahithikana_session";
const VALID_ROLES: UserRole[] = ["tenant", "owner", "tiffin"];
const VALID_LANGS = ["en", "hi", "mr", "bn", "ta", "te", "kn"];

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "sahithikana-dev-session-secret-change-in-prod"
  );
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

function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (!parsed.phone || !parsed.role) return null;
    const role: UserRole = VALID_ROLES.includes(parsed.role as UserRole)
      ? (parsed.role as UserRole)
      : "tenant";

    const verificationStatus: VerificationStatus =
      parsed.verificationStatus === "verified" ||
      parsed.verificationStatus === "rejected_broker" ||
      parsed.verificationStatus === "pending_verification"
        ? parsed.verificationStatus
        : role === "tenant"
        ? "verified"
        : "pending_verification";

    return {
      name: typeof parsed.name === "string" ? parsed.name : "User",
      phone: String(parsed.phone).replace(/\D/g, "").slice(0, 10),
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
          ? parsed.verificationProof.trim()
          : "",
      businessOrKitchenName:
        typeof parsed.businessOrKitchenName === "string"
          ? parsed.businessOrKitchenName.trim()
          : "",
      serviceArea:
        typeof parsed.serviceArea === "string" ? parsed.serviceArea.trim() : "",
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
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return decodeSession(rawToken);
}

export async function GET() {
  try {
    const user = await getCurrentSessionUser();
    return NextResponse.json({ user: user || null }, { status: 200 });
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

    if (rawName.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (rawPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(rawRole as UserRole)) {
      return NextResponse.json(
        { error: "Invalid role selected. Choose tenant, owner, or tiffin." },
        { status: 400 }
      );
    }

    const role = rawRole as UserRole;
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
                ? "Please provide property/building name and locality/city for owner verification."
                : "Please provide kitchen name and meal service area for tiffin verification.",
          },
          { status: 400 }
        );
      }

      if (verificationProof.length < 4) {
        return NextResponse.json(
          {
            error:
              "Please enter ownership/ID or kitchen hygiene/FSSAI/address proof reference for verification review.",
          },
          { status: 400 }
        );
      }

      if (
        existingSession &&
        existingSession.phone === rawPhone &&
        existingSession.role === role &&
        existingSession.verificationStatus === "rejected_broker"
      ) {
        return NextResponse.json(
          {
            error:
              "This account was flagged/rejected during anti-broker review. Contact admin support.",
          },
          { status: 403 }
        );
      }

      if (
        existingSession &&
        existingSession.phone === rawPhone &&
        existingSession.role === role &&
        existingSession.verificationStatus === "verified" &&
        existingSession.businessOrKitchenName === businessOrKitchenName &&
        existingSession.verificationProof === verificationProof
      ) {
        verificationStatus = "verified";
      } else {
        verificationStatus = "pending_verification";
      }
    }

    const preferredLang = VALID_LANGS.includes(rawLang) ? rawLang : "en";

    const sessionPayload: SessionPayload = {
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
      { error: "Failed to process login/signup request." },
      { status: 500 }
    );
  }
}