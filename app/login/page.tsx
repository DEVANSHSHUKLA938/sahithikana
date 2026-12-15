"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  UserCheck,
  Building2,
  UtensilsCrossed,
  Mic,
  Volume2,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import PaymentCheckoutModal, {
  CheckoutPlanId,
} from "@/components/PaymentCheckoutModal";

type RoleChoice = "tenant" | "owner" | "tiffin";

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionInstanceLike;
}

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}

function normalizeInitialRole(rawRole: string | null): RoleChoice {
  if (rawRole === "owner" || rawRole === "tiffin" || rawRole === "tenant") {
    return rawRole;
  }
  return "tenant";
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const initialRole = normalizeInitialRole(searchParams.get("role"));

  const [role, setRole] = useState<RoleChoice>(initialRole);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState("en");

  const [nonBrokerDeclared, setNonBrokerDeclared] = useState(false);
  const [businessOrKitchenName, setBusinessOrKitchenName] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [verificationProof, setVerificationProof] = useState("");

  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<{
    id: CheckoutPlanId;
    label: string;
    amount: number;
  }>({
    id: "tenant_vault_pro",
    label: "Saboot Vault & Agreement Audit Pass",
    amount: 199,
  });

  useEffect(() => {
    setRole(normalizeInitialRole(searchParams.get("role")));
  }, [searchParams]);

  function handleVoiceGuide() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setStatusMessage(
        "Choose Tenant, Property Owner, or Tiffin Service, enter your name and 10-digit mobile number, and complete the anti-broker check if listing rooms or tiffins."
      );
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const text =
        "Select whether you are a Tenant, Property Owner, or Tiffin Service. Enter your name and 10-digit phone number. Owners and tiffin kitchens must confirm they are not brokers and add verification details.";
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = preferredLang === "hi" ? "hi-IN" : "en-IN";
      window.speechSynthesis.speak(utter);
      setStatusMessage("Playing short voice guide.");
    } catch {
      setStatusMessage("Voice guide ready on screen.");
    }
  }

  function handleVoiceFill() {
    if (typeof window === "undefined") return;
    const winWithSpeech = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructorLike;
      webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
    };
    const SpeechRec =
      winWithSpeech.SpeechRecognition || winWithSpeech.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMessage(
        "Voice input is not supported in this browser. Type your details directly."
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = preferredLang === "hi" ? "hi-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      setErrorMessage("");

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        const spoken =
          event.results?.[0]?.[0]?.transcript?.trim() || "";
        const digitsOnly = spoken.replace(/\D/g, "");
        if (digitsOnly.length >= 10) {
          setPhone(digitsOnly.slice(-10));
          setStatusMessage(`Captured mobile number: ${digitsOnly.slice(-10)}`);
        } else if (spoken) {
          setName((prev) => (prev ? prev : spoken.slice(0, 60)));
          setStatusMessage(`Captured text: "${spoken}"`);
        }
      };

      rec.onerror = () => {
        setErrorMessage("Could not hear clearly. Try typing or speaking again.");
      };

      rec.onend = () => {
        setListening(false);
      };

      rec.start();
    } catch {
      setListening(false);
      setErrorMessage("Microphone permission or voice input unavailable.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
    const cleanParent = parentPhone.replace(/\D/g, "").slice(0, 10);

    if (cleanName.length < 2) {
      setErrorMessage("Please enter your full name (at least 2 letters).");
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (role !== "tenant") {
      if (!nonBrokerDeclared) {
        setErrorMessage(
          "Please confirm the anti-broker declaration before continuing."
        );
        return;
      }
      if (
        businessOrKitchenName.trim().length < 2 ||
        serviceArea.trim().length < 2 ||
        verificationProof.trim().length < 4
      ) {
        setErrorMessage(
          "Enter your property/kitchen name, area/city, and ownership/kitchen proof reference."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          parentPhone: cleanParent,
          role,
          preferredLang,
          nonBrokerDeclared: role === "tenant" ? true : nonBrokerDeclared,
          businessOrKitchenName: businessOrKitchenName.trim(),
          serviceArea: serviceArea.trim(),
          verificationProof: verificationProof.trim(),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        user?: { role?: string; verificationStatus?: string };
      };

      if (!res.ok) {
        setErrorMessage(data.error || "Sign-in could not be completed.");
        setSubmitting(false);
        return;
      }

      window.dispatchEvent(new Event("sahithikana-auth-change"));

      if (role === "tenant") {
        router.push(nextPath);
      } else {
        router.push("/");
      }
    } catch {
      setErrorMessage("Network error while signing in.");
      setSubmitting(false);
    }
  }

  function openPlanCheckout(
    id: CheckoutPlanId,
    label: string,
    amount: number
  ) {
    setErrorMessage("");
    if (phone.replace(/\D/g, "").length !== 10 || name.trim().length < 2) {
      setErrorMessage(
        "Save your name and 10-digit mobile number above first so your payment receipt links to your session."
      );
      return;
    }
    setCheckoutPlan({ id, label, amount });
    setCheckoutOpen(true);
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-white/10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            SahiThikana Access &amp; Anti-Broker Check
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceGuide}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold px-3 py-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Listen
            </button>
            <button
              type="button"
              onClick={handleVoiceFill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold px-3 py-1.5 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              {listening ? "Listening..." : "Speak"}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            Sign in or create your role account.
          </h1>
          <p className="text-xs sm:text-sm text-stone-300">
            Pick your role below. Direct owners and home kitchens confirm
            anti-broker details before listing access opens.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setRole("tenant")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "tenant"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">Tenant</span>
              <UserCheck className="w-4 h-4 text-teal-700" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "tenant" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              Rooms, vault &amp; tiffins
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("owner")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "owner"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">Owner</span>
              <Building2 className="w-4 h-4 text-teal-700" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "owner" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              Direct room owner
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("tiffin")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "tiffin"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">Tiffin</span>
              <UtensilsCrossed className="w-4 h-4 text-orange-600" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "tiffin" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              Real home kitchen
            </p>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        {statusMessage && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3.5 flex items-center gap-2 text-xs font-semibold text-teal-950">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Mobile Number (10 digits) *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Family / Guardian Phone (Optional)
              </label>
              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="Optional 10-digit number"
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Language
              </label>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value)}
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900 bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="mr">Marathi</option>
                <option value="bn">Bengali</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="kn">Kannada</option>
              </select>
            </div>
          </div>

          {role !== "tenant" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3.5">
              <div className="text-xs font-extrabold text-stone-900">
                {role === "owner"
                  ? "Direct Owner & Anti-Broker Verification"
                  : "Real Kitchen & Anti-Broker Verification"}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {role === "owner"
                      ? "Property / House Name *"
                      : "Kitchen / Tiffin Name *"}
                  </label>
                  <input
                    type="text"
                    value={businessOrKitchenName}
                    onChange={(e) => setBusinessOrKitchenName(e.target.value)}
                    placeholder={
                      role === "owner"
                        ? "e.g., Shukla Niwas"
                        : "e.g., Ghar Ki Rasoi Tiffin"
                    }
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    City &amp; Area *
                  </label>
                  <input
                    type="text"
                    value={serviceArea}
                    onChange={(e) => setServiceArea(e.target.value)}
                    placeholder="e.g., Civil Lines, Prayagraj"
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {role === "owner"
                    ? "Ownership / Utility / ID Reference *"
                    : "Kitchen Hygiene / FSSAI / Address Proof Ref *"}
                </label>
                <input
                  type="text"
                  value={verificationProof}
                  onChange={(e) => setVerificationProof(e.target.value)}
                  placeholder="Electricity bill ref, property tax ref, or FSSAI/kitchen note"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonBrokerDeclared}
                  onChange={(e) => setNonBrokerDeclared(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300"
                />
                <span>
                  {role === "owner"
                    ? "I declare I am the genuine owner/caretaker and not a brokerage agent."
                    : "I declare I run a genuine home/mess kitchen and not a brokerage middleman."}
                </span>
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-teal-900 hover:bg-teal-800 disabled:opacity-50 text-white font-extrabold text-sm px-6 py-3 transition cursor-pointer"
            >
              {submitting ? "Saving Session..." : "Continue to Workspace"}
            </button>

            <Link
              href="/"
              className="text-xs font-bold text-stone-600 hover:text-stone-900"
            >
              ← Back to Home
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              Quick Checkout Passes (Server-Verified)
            </h2>
            <p className="text-xs text-stone-600">
              Test order creation + signature verification for trials, vault
              audit, or owner listing spotlight.
            </p>
          </div>
          <CreditCard className="w-5 h-5 text-teal-800 shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <button
            type="button"
            onClick={() =>
              openPlanCheckout(
                "tenant_vault_pro",
                "Saboot Vault & Agreement Audit Pass",
                199
              )
            }
            className="rounded-2xl border border-stone-200 hover:border-teal-700 p-4 text-left transition cursor-pointer"
          >
            <div className="font-extrabold text-stone-900">
              Saboot Vault Audit — ₹199
            </div>
            <div className="text-stone-600 mt-0.5">
              Agreement check &amp; move-in proof log
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              openPlanCheckout(
                "tiffin_trial_3d",
                "3-Day Verified Home-Tiffin Trial",
                299
              )
            }
            className="rounded-2xl border border-stone-200 hover:border-orange-600 p-4 text-left transition cursor-pointer"
          >
            <div className="font-extrabold text-stone-900">
              3-Day Tiffin Trial — ₹299
            </div>
            <div className="text-stone-600 mt-0.5">
              Taste meals before monthly commitment
            </div>
          </button>
        </div>
      </section>

      <PaymentCheckoutModal
        isOpen={checkoutOpen}
        planId={checkoutPlan.id}
        planLabel={checkoutPlan.label}
        amountInr={checkoutPlan.amount}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(rec) =>
          setStatusMessage(
            `Paid ₹${rec.amountInr} for ${rec.planTitle} (Ref: ${rec.receiptRef}).`
          )
        }
      />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-stone-600">
          Loading sign-in...
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}