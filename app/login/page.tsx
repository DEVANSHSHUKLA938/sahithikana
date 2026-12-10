"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  UserCheck,
  Building2,
  UtensilsCrossed,
  Phone,
  User,
  ArrowRight,
  CheckCircle2,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  FileBadge2,
} from "lucide-react";
import { useLang } from "@/components/LangContext";

export type UserRole = "tenant" | "owner" | "tiffin";
export type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface AuthUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: UserRole | string;
  parentPhone?: string;
  preferredLang?: string;
  nonBrokerDeclared?: boolean;
  verificationStatus?: VerificationStatus | string;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
}

interface AuthResponse {
  user?: AuthUser | null;
  error?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
type VoiceFieldTarget = "name" | "phone" | "parentPhone";
type AppLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";

const LANGUAGES: { code: AppLang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "bn", label: "বাংলা (Bangla)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
];

const WORD_TO_DIGIT: Record<string, string> = {
  zero: "0",
  oh: "0",
  o: "0",
  shunya: "0",
  sunya: "0",
  one: "1",
  ek: "1",
  two: "2",
  do: "2",
  three: "3",
  teen: "3",
  tin: "3",
  four: "4",
  char: "4",
  five: "5",
  paanch: "5",
  panch: "5",
  six: "6",
  chhah: "6",
  chhe: "6",
  seven: "7",
  saat: "7",
  sat: "7",
  eight: "8",
  aath: "8",
  ath: "8",
  nine: "9",
  nau: "9",
  no: "9",
};

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function extractTenDigitsFromTranscript(transcript: string): string {
  const tokens = transcript
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let digits = "";
  for (const token of tokens) {
    if (WORD_TO_DIGIT[token] !== undefined) {
      digits += WORD_TO_DIGIT[token];
    } else {
      digits += token.replace(/\D/g, "");
    }
  }
  return digits.slice(0, 10);
}

function normalizeLang(raw: string | null | undefined): AppLang {
  const validCodes: AppLang[] = ["en", "hi", "mr", "bn", "ta", "te", "kn"];
  if (raw && validCodes.includes(raw as AppLang)) {
    return raw as AppLang;
  }
  return "en";
}

function normalizeRole(raw: string | null | undefined): UserRole {
  if (raw === "owner" || raw === "tiffin" || raw === "tenant") {
    return raw;
  }
  return "tenant";
}

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

function buildVoiceGuideText(selectedRole: UserRole): string {
  if (selectedRole === "owner") {
    return (
      "Property Owner login selected. Enter your name, 10 digit mobile number, " +
      "property name, locality, and ownership proof, confirm you are not a broker, " +
      "and tap Continue as Property Owner."
    );
  }
  if (selectedRole === "tiffin") {
    return (
      "Tiffin Service login selected. Enter your name, 10 digit mobile number, " +
      "kitchen name, delivery area, and hygiene or registration proof, confirm you " +
      "are not a broker, and tap Continue as Tiffin Service."
    );
  }
  return (
    "Tenant login selected. Enter your full name and 10 digit mobile number. " +
    "Parent mobile number is optional. Choose your language and tap Continue as Tenant."
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, setLang } = useLang();

  const nextParam = sanitizeNextPath(searchParams.get("next"));
  const requestedRole = searchParams.get("role");

  const [role, setRole] = useState<UserRole>(normalizeRole(requestedRole));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState<AppLang>(
    normalizeLang(lang)
  );

  const [businessOrKitchenName, setBusinessOrKitchenName] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [verificationProof, setVerificationProof] = useState("");
  const [nonBrokerDeclared, setNonBrokerDeclared] = useState(false);

  const [existingUser, setExistingUser] = useState<AuthUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [voiceSupported, setVoiceSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");

  const [micSupported, setMicSupported] = useState(false);
  const [listeningField, setListeningField] = useState<VoiceFieldTarget | null>(
    null
  );
  const [micNote, setMicNote] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("speechSynthesis" in window) {
        setVoiceSupported(true);
      }
      if (getSpeechRecognitionCtor()) {
        setMicSupported(true);
      }
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore cleanup stop error
        }
      }
    };
  }, []);

  useEffect(() => {
    setPreferredLang(normalizeLang(lang));
  }, [lang]);

  useEffect(() => {
    let active = true;
    async function loadCurrentSession() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as AuthResponse;
        if (!active) return;
        if (data.user && data.user.phone) {
          setExistingUser(data.user);
          if (data.user.name) setName(data.user.name);
          if (data.user.phone) setPhone(data.user.phone);
          if (data.user.parentPhone) setParentPhone(data.user.parentPhone);
          if (data.user.role) {
            setRole(normalizeRole(data.user.role));
          }
          if (data.user.preferredLang) {
            setPreferredLang(normalizeLang(data.user.preferredLang));
          }
          if (data.user.businessOrKitchenName) {
            setBusinessOrKitchenName(data.user.businessOrKitchenName);
          }
          if (data.user.serviceArea) {
            setServiceArea(data.user.serviceArea);
          }
          if (data.user.verificationProof) {
            setVerificationProof(data.user.verificationProof);
          }
          if (typeof data.user.nonBrokerDeclared === "boolean") {
            setNonBrokerDeclared(data.user.nonBrokerDeclared);
          }
        }
      } catch {
        // Ignore unauthenticated session check error
      }
    }
    void loadCurrentSession();
    return () => {
      active = false;
    };
  }, []);

  function speakLoginGuide(targetRole: UserRole = role) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceSupported(false);
      setVoiceNote("Voice guidance is not supported on this browser.");
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(
      buildVoiceGuideText(targetRole)
    );
    utterance.lang = "en-IN";
    utterance.rate = 0.96;
    utterance.onstart = () => {
      setSpeaking(true);
      setVoiceNote("Playing spoken login instructions...");
    };
    utterance.onend = () => {
      setSpeaking(false);
      setVoiceNote("Spoken instructions finished.");
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setVoiceNote("Unable to play voice guidance on this device.");
    };

    setVoiceSupported(true);
    synth.speak(utterance);
  }

  function stopLoginGuide() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setVoiceNote("Voice guidance stopped.");
  }

  function stopVoiceInput() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      recognitionRef.current = null;
    }
    setListeningField(null);
  }

  function startVoiceInput(target: VoiceFieldTarget) {
    if (listeningField === target) {
      stopVoiceInput();
      setMicNote("Voice input stopped.");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicSupported(false);
      setMicNote(
        "Voice typing is not supported on this browser. Please type directly."
      );
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }

    stopVoiceInput();
    setErrorMsg("");

    const recognition = new Ctor();
    recognition.lang = preferredLang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const spokenText = event.results?.[0]?.[0]?.transcript?.trim() || "";
      if (!spokenText) {
        setMicNote("Could not hear clearly. Please try speaking again.");
        return;
      }

      if (target === "name") {
        setName(spokenText);
        setMicNote(`Filled Name: "${spokenText}"`);
      } else if (target === "phone") {
        const digits = extractTenDigitsFromTranscript(spokenText);
        if (digits.length > 0) {
          setPhone(digits);
          setMicNote(
            digits.length === 10
              ? `Filled 10-digit Mobile: ${digits}`
              : `Captured ${digits.length} digits (${digits}). Speak remaining digits or type.`
          );
        } else {
          setMicNote(`Heard "${spokenText}". Please speak or type 10 digits.`);
        }
      } else if (target === "parentPhone") {
        const digits = extractTenDigitsFromTranscript(spokenText);
        if (digits.length > 0) {
          setParentPhone(digits);
          setMicNote(`Filled Parent Mobile: ${digits}`);
        } else {
          setMicNote(
            `Heard "${spokenText}". Please speak or type parent mobile digits.`
          );
        }
      }
    };

    recognition.onerror = (event: { error?: string }) => {
      setListeningField(null);
      recognitionRef.current = null;
      if (event.error === "not-allowed") {
        setMicNote(
          "Microphone permission denied. Allow mic in browser or type."
        );
      } else {
        setMicNote("Voice capture interrupted. Tap mic to try again.");
      }
    };

    recognition.onend = () => {
      setListeningField(null);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setListeningField(target);
    setMicSupported(true);
    setMicNote(
      target === "name"
        ? "Listening for Full Name... Speak now."
        : target === "phone"
        ? "Listening for 10-digit Mobile Number... Speak digits clearly."
        : "Listening for Parent Mobile Number... Speak digits clearly."
    );

    try {
      recognition.start();
    } catch {
      setListeningField(null);
      recognitionRef.current = null;
      setMicNote("Could not start microphone. Please try again.");
    }
  }

  function handleRoleSelect(nextRole: UserRole) {
    setRole(nextRole);
    setErrorMsg("");
    if (voiceSupported) {
      speakLoginGuide(nextRole);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    stopVoiceInput();

    const trimmedName = name.trim();
    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
    const cleanParent = parentPhone.replace(/\D/g, "").slice(0, 10);
    const cleanBusinessOrKitchen = businessOrKitchenName.trim();
    const cleanArea = serviceArea.trim();
    const cleanProof = verificationProof.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (role === "owner" || role === "tiffin") {
      if (cleanBusinessOrKitchen.length < 2) {
        setErrorMsg(
          role === "owner"
            ? "Please enter your property or building name."
            : "Please enter your home/commercial kitchen name."
        );
        return;
      }
      if (cleanArea.length < 2) {
        setErrorMsg(
          role === "owner"
            ? "Please enter your property city and locality."
            : "Please enter your tiffin delivery locality and city."
        );
        return;
      }
      if (cleanProof.length < 4) {
        setErrorMsg(
          role === "owner"
            ? "Please enter ownership / electricity bill / ID proof reference."
            : "Please enter kitchen hygiene / FSSAI / local address proof reference."
        );
        return;
      }
      if (!nonBrokerDeclared) {
        setErrorMsg(
          "You must confirm the Anti-Broker & Direct Provider Declaration to continue."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const applyLang = setLang as (next: AppLang) => void;
      applyLang(preferredLang);

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedName,
          phone: cleanPhone,
          role,
          parentPhone: cleanParent,
          preferredLang,
          businessOrKitchenName: role === "tenant" ? "" : cleanBusinessOrKitchen,
          serviceArea: role === "tenant" ? "" : cleanArea,
          verificationProof: role === "tenant" ? "" : cleanProof,
          nonBrokerDeclared: role === "tenant" ? true : nonBrokerDeclared,
        }),
      });

      const data = (await res.json()) as AuthResponse;
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || "Unable to sign in. Please try again.");
        setSubmitting(false);
        return;
      }

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      window.dispatchEvent(new Event("sahithikana-auth-change"));

      const destination =
        nextParam !== "/"
          ? nextParam
          : role === "owner"
          ? "/owner/list"
          : role === "tiffin"
          ? "/tiffin"
          : "/";

      router.push(destination);
      router.refresh();
    } catch (err) {
      console.error("[LoginPage] Submit error:", err);
      setErrorMsg("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            SahiThikana Zero-Brokerage Role Entry
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Sign In or Create Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Choose your role first. Property Owners and Tiffin Services must pass
            anti-broker declaration and verification before full publishing access.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-700 font-semibold">
            {speaking
              ? "Listening to spoken login guide..."
              : "Need instructions spoken aloud?"}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => speakLoginGuide(role)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-3 py-1.5 transition cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {speaking ? "Replay Guide" : "Speak Guide"}
            </button>
            {speaking && (
              <button
                type="button"
                onClick={stopLoginGuide}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold px-2.5 py-1.5 transition cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5" />
                Stop
              </button>
            )}
          </div>
          {voiceNote && (
            <p className="w-full text-[11px] font-medium text-slate-600">
              {voiceNote}
            </p>
          )}
          {micNote && (
            <p className="w-full text-[11px] font-semibold text-teal-800">
              {micNote}
            </p>
          )}
          {!micSupported && (
            <p className="w-full text-[11px] text-slate-500">
              Voice typing works best on Chrome/Edge; typing works on every browser.
            </p>
          )}
        </div>

        {existingUser && existingUser.phone && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-950">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                Signed in as{" "}
                <span className="font-bold">{existingUser.name || "User"}</span>{" "}
                ({existingUser.phone}) • Role:{" "}
                <span className="font-bold uppercase">
                  {existingUser.role || "tenant"}
                </span>
                {existingUser.role !== "tenant" && (
                  <span className="ml-1 text-xs font-semibold">
                    [{existingUser.verificationStatus || "pending_verification"}]
                  </span>
                )}
              </div>
            </div>
            <Link
              href={nextParam}
              className="text-xs font-bold text-emerald-900 underline shrink-0"
            >
              Continue
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              1. Select Your Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleRoleSelect("tenant")}
                className={`flex items-start gap-2.5 p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                  role === "tenant"
                    ? "border-teal-700 bg-teal-50/70"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <UserCheck
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    role === "tenant" ? "text-teal-700" : "text-slate-500"
                  }`}
                />
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    Tenant
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Find verified rooms, tiffins &amp; rent protection
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect("owner")}
                className={`flex items-start gap-2.5 p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                  role === "owner"
                    ? "border-teal-700 bg-teal-50/70"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <Building2
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    role === "owner" ? "text-teal-700" : "text-slate-500"
                  }`}
                />
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    Property Owner
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Direct owner room listings (anti-broker checked)
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect("tiffin")}
                className={`flex items-start gap-2.5 p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                  role === "tiffin"
                    ? "border-teal-700 bg-teal-50/70"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <UtensilsCrossed
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    role === "tiffin" ? "text-teal-700" : "text-slate-500"
                  }`}
                />
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    Tiffin Service
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Real home/mess kitchen provider (verified)
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="login-name"
                className="block text-xs font-bold text-slate-700"
              >
                Full Name *
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput("name")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  listeningField === "name"
                    ? "bg-red-600 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                }`}
              >
                {listeningField === "name" ? (
                  <>
                    <MicOff className="w-3 h-3" />
                    Listening...
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3" />
                    Speak Name
                  </>
                )}
              </button>
            </div>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full border border-slate-300 focus:border-teal-700 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="login-phone"
                className="block text-xs font-bold text-slate-700"
              >
                Mobile Number (10 digits) *
              </label>
              <button
                type="button"
                onClick={() => startVoiceInput("phone")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  listeningField === "phone"
                    ? "bg-red-600 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                }`}
              >
                {listeningField === "phone" ? (
                  <>
                    <MicOff className="w-3 h-3" />
                    Listening...
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3" />
                    Speak Number
                  </>
                )}
              </button>
            </div>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-phone"
                type="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="9876543210"
                className="w-full border border-slate-300 focus:border-teal-700 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          {role === "tenant" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="login-parent-phone"
                  className="block text-xs font-bold text-slate-700"
                >
                  Parent / Guardian Mobile (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => startVoiceInput("parentPhone")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    listeningField === "parentPhone"
                      ? "bg-red-600 text-white"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  {listeningField === "parentPhone" ? (
                    <>
                      <MicOff className="w-3 h-3" />
                      Listening...
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3" />
                      Speak Parent No.
                    </>
                  )}
                </button>
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-parent-phone"
                  type="tel"
                  inputMode="numeric"
                  value={parentPhone}
                  onChange={(e) =>
                    setParentPhone(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="10-digit parent number for sharing tours"
                  className="w-full border border-slate-300 focus:border-teal-700 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>
          )}

          {(role === "owner" || role === "tiffin") && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-950">
                <FileBadge2 className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  {role === "owner"
                    ? "Anti-Broker & Property Ownership Verification"
                    : "Anti-Broker & Real Kitchen Provider Verification"}
                </span>
              </div>

              <div>
                <label
                  htmlFor="login-business-name"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  {role === "owner"
                    ? "Property / Building / Hostel Name *"
                    : "Home / Commercial Kitchen Name *"}
                </label>
                <input
                  id="login-business-name"
                  type="text"
                  required
                  value={businessOrKitchenName}
                  onChange={(e) => setBusinessOrKitchenName(e.target.value)}
                  placeholder={
                    role === "owner"
                      ? "e.g., Shanti Niwas PG / Verma Residency"
                      : "e.g., Annapurna Ghar Ka Khana"
                  }
                  className="w-full border border-slate-300 bg-white focus:border-teal-700 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="login-service-area"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  {role === "owner"
                    ? "Property Locality & City *"
                    : "Meal Delivery Locality & City *"}
                </label>
                <input
                  id="login-service-area"
                  type="text"
                  required
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  placeholder={
                    role === "owner"
                      ? "e.g., Robertsganj, Sonbhadra"
                      : "e.g., Civil Lines, Prayagraj"
                  }
                  className="w-full border border-slate-300 bg-white focus:border-teal-700 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="login-verification-proof"
                  className="block text-xs font-bold text-slate-800 mb-1"
                >
                  {role === "owner"
                    ? "Ownership / Utility Bill / Govt ID Reference *"
                    : "Kitchen Hygiene / FSSAI / Address Proof Reference *"}
                </label>
                <input
                  id="login-verification-proof"
                  type="text"
                  required
                  value={verificationProof}
                  onChange={(e) => setVerificationProof(e.target.value)}
                  placeholder={
                    role === "owner"
                      ? "e.g., Electricity bill consumer no. or house tax ID"
                      : "e.g., FSSAI / kitchen address / live kitchen video note"
                  }
                  className="w-full border border-slate-300 bg-white focus:border-teal-700 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-slate-900"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonBrokerDeclared}
                  onChange={(e) => setNonBrokerDeclared(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  {role === "owner"
                    ? "I declare I am a genuine property owner/manager, NOT a real-estate broker or middleman charging brokerage. My account starts in pending_verification until approved."
                    : "I declare I operate a genuine tiffin/meal kitchen, NOT a food broker/aggregator middleman. My account starts in pending_verification until approved."}
                </span>
              </label>
            </div>
          )}

          <div>
            <label
              htmlFor="login-lang"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Preferred Language
            </label>
            <div className="relative">
              <select
                id="login-lang"
                value={preferredLang}
                onChange={(e) => setPreferredLang(normalizeLang(e.target.value))}
                className="w-full border border-slate-300 focus:border-teal-700 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-50 text-white font-bold py-3 px-4 text-sm transition cursor-pointer"
          >
            {submitting
              ? "Signing in..."
              : role === "owner"
              ? "Submit & Continue as Property Owner"
              : role === "tiffin"
              ? "Submit & Continue as Tiffin Service"
              : "Continue as Tenant"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-800 font-medium">
            ← Back to Home
          </Link>
          <span>Zero Brokerage • Role-Verified Access</span>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-2xl mx-auto px-4 py-12">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
            Loading login screen...
          </div>
        </main>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}