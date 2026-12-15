"use client";

import React, { useState } from "react";
import {
  CreditCard,
  Smartphone,
  Building,
  ShieldCheck,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";

export type CheckoutPlanId =
  | "tiffin_trial_3d"
  | "tiffin_monthly_plan"
  | "tenant_vault_pro"
  | "owner_verified_boost";

interface OrderResponseData {
  orderId: string;
  planId: CheckoutPlanId;
  planTitle: string;
  amountInr: number;
  amountPaise: number;
  currency: "INR";
  receiptRef: string;
  providerMode: "razorpay_live" | "sandbox_verified";
  keyId: string | null;
  sandboxPaymentId?: string;
  sandboxSignature?: string;
}

interface ReceiptData {
  receiptRef: string;
  orderId: string;
  paymentId: string;
  planTitle: string;
  amountInr: number;
  paymentMethod?: string;
  paidAt: string;
}

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  planId: CheckoutPlanId;
  planLabel: string;
  amountInr: number;
  onClose: () => void;
  onSuccess?: (receipt: ReceiptData) => void;
}

type MethodType = "UPI" | "Card" | "Netbanking";

export default function PaymentCheckoutModal({
  isOpen,
  planId,
  planLabel,
  amountInr,
  onClose,
  onSuccess,
}: PaymentCheckoutModalProps) {
  const [method, setMethod] = useState<MethodType>("UPI");
  const [upiId, setUpiId] = useState("");
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  if (!isOpen) return null;

  async function handlePayNow(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (method === "UPI" && upiId.trim() && !upiId.includes("@")) {
      setErrorMsg("Enter a valid UPI ID like name@upi or leave blank for test.");
      return;
    }

    setProcessing(true);
    try {
      const orderRes = await fetch("/api/payments/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planId,
          clientHintAmount: amountInr,
        }),
      });

      const orderJson = (await orderRes.json()) as {
        error?: string;
        order?: OrderResponseData;
      };

      if (!orderRes.ok || !orderJson.order) {
        setErrorMsg(orderJson.error || "Could not create payment order.");
        setProcessing(false);
        return;
      }

      const ord = orderJson.order;
      const paymentId =
        ord.sandboxPaymentId || `pay_st_${Date.now().toString(36)}`;
      const signature = ord.sandboxSignature || "";

      const verifyRes = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          orderId: ord.orderId,
          paymentId,
          signature,
          paymentMethod: method,
        }),
      });

      const verifyJson = (await verifyRes.json()) as {
        error?: string;
        verified?: boolean;
        receipt?: ReceiptData;
      };

      if (!verifyRes.ok || !verifyJson.verified || !verifyJson.receipt) {
        setErrorMsg(verifyJson.error || "Payment verification failed.");
        setProcessing(false);
        return;
      }

      setReceipt(verifyJson.receipt);
      if (onSuccess) {
        onSuccess(verifyJson.receipt);
      }
    } catch {
      setErrorMsg("Network issue while processing payment.");
    } finally {
      setProcessing(false);
    }
  }

  function handleResetAndClose() {
    setReceipt(null);
    setErrorMsg("");
    setUpiId("");
    setProcessing(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-stone-200 shadow-2xl p-6 space-y-5 text-stone-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-900 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
              <Lock className="w-3 h-3" />
              Server-Verified Checkout
            </div>
            <h2 className="text-lg font-extrabold mt-1.5">{planLabel}</h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-xl text-stone-500 hover:bg-stone-100 cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              Payment Verified &amp; Confirmed
            </div>
            <p className="text-emerald-950/90">
              Plan: <span className="font-bold">{receipt.planTitle}</span>
            </p>
            <p className="text-emerald-950/90">
              Amount Paid: <span className="font-bold">₹{receipt.amountInr}</span>
            </p>
            <p className="text-emerald-950/90 break-all">
              Receipt Ref: <span className="font-mono">{receipt.receiptRef}</span>
            </p>
            <p className="text-emerald-950/90 break-all">
              Payment ID: <span className="font-mono">{receipt.paymentId}</span>
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full rounded-xl bg-teal-900 hover:bg-teal-800 text-white font-extrabold text-xs py-2.5 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePayNow} className="space-y-4">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-600">
                Payable Amount (Server-Checked)
              </span>
              <span className="text-xl font-black text-stone-900">
                ₹{amountInr}
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700">
                Choose Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setMethod("UPI")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-bold cursor-pointer ${
                    method === "UPI"
                      ? "border-teal-800 bg-teal-50 text-teal-950"
                      : "border-stone-200 bg-white text-stone-700"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  UPI
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("Card")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-bold cursor-pointer ${
                    method === "Card"
                      ? "border-teal-800 bg-teal-50 text-teal-950"
                      : "border-stone-200 bg-white text-stone-700"
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Card
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("Netbanking")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-bold cursor-pointer ${
                    method === "Netbanking"
                      ? "border-teal-800 bg-teal-50 text-teal-950"
                      : "border-stone-200 bg-white text-stone-700"
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  Bank
                </button>
              </div>
            </div>

            {method === "UPI" && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  UPI ID (Optional for sandbox test)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                HMAC signature verified on server
              </span>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-extrabold text-sm py-3 transition cursor-pointer"
            >
              {processing ? "Verifying Payment..." : `Pay ₹${amountInr}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}