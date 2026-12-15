import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentSessionUser } from "@/app/api/auth/route";

export type PaymentPlanId =
  | "tiffin_trial_3d"
  | "tiffin_monthly_plan"
  | "tenant_vault_pro"
  | "owner_verified_boost";

interface PlanConfig {
  id: PaymentPlanId;
  title: string;
  amountInr: number;
  allowedRoles: ("tenant" | "owner" | "tiffin")[];
}

const SERVER_PLAN_CATALOG: Record<PaymentPlanId, PlanConfig> = {
  tiffin_trial_3d: {
    id: "tiffin_trial_3d",
    title: "3-Day Verified Home-Tiffin Trial",
    amountInr: 299,
    allowedRoles: ["tenant"],
  },
  tiffin_monthly_plan: {
    id: "tiffin_monthly_plan",
    title: "30-Day Home-Tiffin Subscription",
    amountInr: 2499,
    allowedRoles: ["tenant"],
  },
  tenant_vault_pro: {
    id: "tenant_vault_pro",
    title: "Saboot Vault & Agreement Audit Pass",
    amountInr: 199,
    allowedRoles: ["tenant"],
  },
  owner_verified_boost: {
    id: "owner_verified_boost",
    title: "Verified Owner Direct Listing Spotlight (30 Days)",
    amountInr: 499,
    allowedRoles: ["owner"],
  },
};

export interface StoredPaymentOrder {
  orderId: string;
  planId: PaymentPlanId;
  planTitle: string;
  amountInr: number;
  amountPaise: number;
  currency: "INR";
  userPhone: string;
  userRole: string;
  providerMode: "razorpay_live" | "sandbox_verified";
  status: "created" | "paid";
  receiptRef: string;
  createdAt: string;
  paidAt?: string;
  paymentId?: string;
}

const globalForPayments = globalThis as unknown as {
  __sahithikanaOrders?: Map<string, StoredPaymentOrder>;
};

export function getOrderStore(): Map<string, StoredPaymentOrder> {
  if (!globalForPayments.__sahithikanaOrders) {
    globalForPayments.__sahithikanaOrders = new Map();
  }
  return globalForPayments.__sahithikanaOrders;
}

function getSigningSecret(): string {
  return (
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.AUTH_SESSION_SECRET ||
    "sahithikana-local-payment-secret"
  );
}

export function createSandboxSignature(
  orderId: string,
  paymentId: string
): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentSessionUser();
    if (!user || !user.phone) {
      return NextResponse.json(
        { error: "Please sign in before starting a payment." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const rawPlanId =
      typeof body.planId === "string" ? body.planId.trim() : "";

    if (!(rawPlanId in SERVER_PLAN_CATALOG)) {
      return NextResponse.json(
        { error: "Invalid payment plan selected." },
        { status: 400 }
      );
    }

    const plan = SERVER_PLAN_CATALOG[rawPlanId as PaymentPlanId];

    if (!plan.allowedRoles.includes(user.role)) {
      return NextResponse.json(
        {
          error: `Your current role (${user.role}) cannot purchase "${plan.title}".`,
        },
        { status: 403 }
      );
    }

    if (user.role === "owner" && user.verificationStatus !== "verified") {
      return NextResponse.json(
        {
          error:
            "Complete Property Owner anti-broker verification before activating listing boost.",
        },
        { status: 403 }
      );
    }

    const amountPaise = plan.amountInr * 100;
    const receiptRef = `st_${Date.now()}_${user.phone.slice(-4)}`;

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID || "";
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || "";

    let orderId = `order_st_${crypto.randomBytes(8).toString("hex")}`;
    let providerMode: "razorpay_live" | "sandbox_verified" =
      "sandbox_verified";

    if (razorpayKeyId && razorpayKeySecret) {
      const authHeader = Buffer.from(
        `${razorpayKeyId}:${razorpayKeySecret}`
      ).toString("base64");

      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: receiptRef,
          notes: {
            planId: plan.id,
            userPhone: user.phone,
            userRole: user.role,
          },
        }),
      });

      if (!rzpRes.ok) {
        return NextResponse.json(
          { error: "Payment gateway order creation failed. Try again." },
          { status: 502 }
        );
      }

      const rzpData = (await rzpRes.json()) as { id?: string };
      if (rzpData.id) {
        orderId = rzpData.id;
        providerMode = "razorpay_live";
      }
    }

    const orderRecord: StoredPaymentOrder = {
      orderId,
      planId: plan.id,
      planTitle: plan.title,
      amountInr: plan.amountInr,
      amountPaise,
      currency: "INR",
      userPhone: user.phone,
      userRole: user.role,
      providerMode,
      status: "created",
      receiptRef,
      createdAt: new Date().toISOString(),
    };

    getOrderStore().set(orderId, orderRecord);

    const sandboxPaymentId = `pay_st_${crypto.randomBytes(6).toString("hex")}`;
    const sandboxSignature =
      providerMode === "sandbox_verified"
        ? createSandboxSignature(orderId, sandboxPaymentId)
        : undefined;

    return NextResponse.json(
      {
        order: {
          orderId: orderRecord.orderId,
          planId: orderRecord.planId,
          planTitle: orderRecord.planTitle,
          amountInr: orderRecord.amountInr,
          amountPaise: orderRecord.amountPaise,
          currency: orderRecord.currency,
          receiptRef: orderRecord.receiptRef,
          providerMode: orderRecord.providerMode,
          keyId: razorpayKeyId || null,
          sandboxPaymentId,
          sandboxSignature,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/payments/order] Error:", err);
    return NextResponse.json(
      { error: "Could not initialize payment order." },
      { status: 500 }
    );
  }
}