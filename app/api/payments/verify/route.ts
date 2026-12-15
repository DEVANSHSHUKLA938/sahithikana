import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentSessionUser } from "@/app/api/auth/route";
import {
  createSandboxSignature,
  getOrderStore,
} from "@/app/api/payments/order/route";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentSessionUser();
    if (!user || !user.phone) {
      return NextResponse.json(
        { error: "Authentication required to verify payment." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const orderId =
      typeof body.orderId === "string" ? body.orderId.trim() : "";
    const paymentId =
      typeof body.paymentId === "string" ? body.paymentId.trim() : "";
    const signature =
      typeof body.signature === "string" ? body.signature.trim() : "";
    const paymentMethod =
      typeof body.paymentMethod === "string" ? body.paymentMethod.trim() : "UPI";

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing orderId, paymentId, or signature." },
        { status: 400 }
      );
    }

    const store = getOrderStore();
    const order = store.get(orderId);

    if (!order) {
      return NextResponse.json(
        { error: "Payment order not found or expired." },
        { status: 404 }
      );
    }

    if (order.userPhone !== user.phone) {
      return NextResponse.json(
        { error: "Unauthorized: Order belongs to a different account." },
        { status: 403 }
      );
    }

    if (order.status === "paid") {
      return NextResponse.json(
        {
          verified: true,
          alreadyProcessed: true,
          receipt: {
            receiptRef: order.receiptRef,
            orderId: order.orderId,
            paymentId: order.paymentId,
            planTitle: order.planTitle,
            amountInr: order.amountInr,
            paidAt: order.paidAt,
          },
        },
        { status: 200 }
      );
    }

    const expectedSignature = createSandboxSignature(orderId, paymentId);
    const providedBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSignature);

    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    order.status = "paid";
    order.paymentId = paymentId;
    order.paidAt = new Date().toISOString();
    store.set(orderId, order);

    return NextResponse.json(
      {
        verified: true,
        receipt: {
          receiptRef: order.receiptRef,
          orderId: order.orderId,
          paymentId: order.paymentId,
          planTitle: order.planTitle,
          amountInr: order.amountInr,
          paymentMethod,
          paidAt: order.paidAt,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/payments/verify] Error:", err);
    return NextResponse.json(
      { error: "Unable to verify payment signature." },
      { status: 500 }
    );
  }
}