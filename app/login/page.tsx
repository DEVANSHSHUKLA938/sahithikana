"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  UserCheck,
  Building2,
  Phone,
  User,
  ArrowRight,
  CheckCircle2,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
} from "lucide-react";
import { useLang } from "@/components/LangContext";

interface AuthUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
  parentPhone?: string;
  preferredLang?: string;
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

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

function buildVoiceGuideText(selectedRole: "tenant" | "owner"): string {
  if (selectedRole === "owner") {
    return (
      "Property Owner login selected. Tap the mic button next to Name or Mobile Number " +
      "to fill fields by speaking, choose your language, and tap Continue as Property Owner."
    );
  }
  return (
    "Student or Tenant login selected. Tap the mic button next to Name or Mobile Number " +
    "to speak your details, or type them directly. Parent mobile is optional."
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, setLang } = useLang();

  const nextParam = sanitizeNextPath(searchParams.get("next"));
  const requestedRole = searchParams.get("role");

  const [role, setRole] = useState<"tenant" | "owner">(
    requestedRole === "owner" ? "owner" : "tenant"
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState<AppLang>(
    normalizeLang(lang)
  );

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
          if (data.user.role === "owner" || data.user.role === "tenant") {
            setRole(data.user.role);
          }
          if (data.user.preferredLang) {
            setPreferredLang(normalizeLang(data.user.preferredLang));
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

  function speakLoginGuide(targetRole: "tenant" | "owner" = role) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceSupported(false);
      setVoiceNote("Voice guidance is not supported on this browser.");
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(buildVoiceGuideText(targetRole));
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
          setMicNote(`Heard "${spokenText}". Please speak or type parent mobile digits.`);
        }
      }
    };

    recognition.onerror = (event: { error?: string }) => {
      setListeningField(null);
      recognitionRef.current = null;
      if (event.error === "not-allowed") {
        setMicNote("Microphone permission denied. Allow mic in browser or type.");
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

  function handleRoleSelect(nextRole: "tenant" | "owner") {
    setRole(nextRole);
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

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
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
      router.push(nextParam);
      router.refresh();
    } catch (err) {
      console.error("[LoginPage] Submit error:", err);
      setErrorMsg("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-xl mx-auto px-4 py-8 sm:py-12">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            SahiThikana Account Access
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Sign In or Create Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Use voice guidance or speak into the mic buttons to fill your details easily.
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
              1. Select Account Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleRoleSelect("tenant")}
                className={`flex items-start gap-3 p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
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
                    Student / Tenant
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Search verified rooms, check agreements &amp; tiffins
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect("owner")}
                className={`flex items-start gap-3 p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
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
                  <div className="text-xs text-slate-600 mt-0.5">
                    List rooms with live video &amp; direct tenant leads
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
                Full Name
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
                Mobile Number (10 digits)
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
              ? "Continue as Property Owner"
              : "Continue as Student / Tenant"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-800 font-medium">
            ← Back to Home
          </Link>
          <span>Zero Brokerage • Verified Rooms</span>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-xl mx-auto px-4 py-12">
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