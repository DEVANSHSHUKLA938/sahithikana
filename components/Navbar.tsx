"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLang } from "@/components/LangContext";
import { LanguageSwitcherBar } from "@/components/SahiThikanaControls";
import BrandLogo from "@/components/BrandLogo";

type SupportedLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";
type VerifiedRole = "" | "tenant" | "owner" | "tiffin" | "admin";

interface NavCopy {
  home: string;
  listProperty: string;
  tiffin: string;
  depositShield: string;
  admin: string;
  rolePrefix: string;
  switchRole: string;
  exit: string;
  modalTitle: string;
  modalDesc: string;
  activeSession: string;
  tenantTitle: string;
  tenantDesc: string;
  ownerTitle: string;
  ownerDesc: string;
  tiffinTitle: string;
  tiffinDesc: string;
  adminTitle: string;
  adminDesc: string;
  openAdmin: string;
  signingOut: string;
  signOutBtn: string;
  fullLogin: string;
  close: string;
}

const NAV_COPY: Record<SupportedLang, NavCopy> = {
  en: {
    home: "Home",
    listProperty: "List Property",
    tiffin: "Tiffin",
    depositShield: "Deposit Shield",
    admin: "Admin",
    rolePrefix: "Role",
    switchRole: "Switch Role / Login",
    exit: "Exit",
    modalTitle: "Verified Login & Account",
    modalDesc: "Continue to verified sign-in. Role permissions are enforced by the server session.",
    activeSession: "Active session",
    tenantTitle: "Tenant",
    tenantDesc: "Browse rooms, tiffins & Deposit Shield",
    ownerTitle: "Property Owner",
    ownerDesc: "Direct owner login & room listing",
    tiffinTitle: "Tiffin Service",
    tiffinDesc: "Manage home kitchen & 3-day trials",
    adminTitle: "Admin Console",
    adminDesc: "Admin access is verified server-side.",
    openAdmin: "Open Admin",
    signingOut: "Signing out...",
    signOutBtn: "Sign Out Session (Exit)",
    fullLogin: "Open full login page",
    close: "Close",
  },
  hi: {
    home: "होम",
    listProperty: "रूम लिस्ट करें",
    tiffin: "टिफिन",
    depositShield: "डिपॉज़िट सुरक्षा",
    admin: "एडमिन",
    rolePrefix: "रोल",
    switchRole: "रोल / लॉगिन",
    exit: "बाहर निकलें",
    modalTitle: "सत्यापित लॉगिन और खाता",
    modalDesc: "सुरक्षित सेशन के लिए लॉगिन पेज खोलें। रोल बदलाव सर्वर से सत्यापित होता है।",
    activeSession: "सक्रिय खाता",
    tenantTitle: "किरायेदार (Tenant)",
    tenantDesc: "कमरे, टिफिन और डिपॉज़िट सुरक्षा देखें",
    ownerTitle: "मकान मालिक (Owner)",
    ownerDesc: "सीधा ओनर लॉगिन और रूम लिस्टिंग",
    tiffinTitle: "टिफिन सेवा (Tiffin)",
    tiffinDesc: "किचन और 3-दिन का ट्रायल मैनेज करें",
    adminTitle: "एडमिन पोर्टल",
    adminDesc: "एडमिन सत्यापन सर्वर-साइड से होता है।",
    openAdmin: "एडमिन खोलें",
    signingOut: "लॉगआउट हो रहा है...",
    signOutBtn: "सेशन समाप्त करें (Exit)",
    fullLogin: "पूरा लॉगिन पेज खोलें",
    close: "बंद करें",
  },
  mr: {
    home: "मुख्यपृष्ठ",
    listProperty: "रूम लिस्ट करा",
    tiffin: "डबा / टिफिन",
    depositShield: "डिपॉझिट सुरक्षा",
    admin: "अ‍ॅडमिन",
    rolePrefix: "भूमिका",
    switchRole: "भूमिका / लॉगिन",
    exit: "बाहेर पडा",
    modalTitle: "सत्यापित लॉगिन आणि खाते",
    modalDesc: "सुरक्षित सेशनसाठी लॉगिन करा. भूमिका सर्व्हरवरून तपासली जाते.",
    activeSession: "सक्रिय खाते",
    tenantTitle: "भाडेकरू (Tenant)",
    tenantDesc: "रूम्स, टिफिन आणि डिपॉझिट सुरक्षा पहा",
    ownerTitle: "घरमालक (Owner)",
    ownerDesc: "थेट मालक लॉगिन आणि रूम लिस्टिंग",
    tiffinTitle: "टिफिन सेवा (Tiffin)",
    tiffinDesc: "किचन आणि ३-दिवस ट्रायल व्यवस्थापित करा",
    adminTitle: "अ‍ॅडमिन कन्सोल",
    adminDesc: "अ‍ॅडमिन प्रवेश सर्व्हर-साइड सत्यापित आहे.",
    openAdmin: "अ‍ॅडमिन उघडा",
    signingOut: "लॉगआउट होत आहे...",
    signOutBtn: "लॉगआउट करा (Exit)",
    fullLogin: "पूर्ण लॉगिन पेज उघडा",
    close: "बंद करा",
  },
  bn: {
    home: "হোম",
    listProperty: "রুম লিস্ট করুন",
    tiffin: "টিফিন",
    depositShield: "ডিপোজিট সুরক্ষা",
    admin: "অ্যাডমিন",
    rolePrefix: "রোল",
    switchRole: "রোল / লগইন",
    exit: "বের হন",
    modalTitle: "ভেরিফায়েড লগইন ও অ্যাকাউন্ট",
    modalDesc: "নিরাপদ সেশনের জন্য লগইন করুন। রোল সার্ভার থেকে যাচাই হয়।",
    activeSession: "সক্রিয় সেশন",
    tenantTitle: "ভাড়াটিয়া (Tenant)",
    tenantDesc: "রুম, টিফিন এবং ডিপোজিট সুরক্ষা দেখুন",
    ownerTitle: "বাড়ির মালিক (Owner)",
    ownerDesc: "সরাসরি মালিক লগইন ও রুম লিস্টিং",
    tiffinTitle: "টিফিন সার্ভিস (Tiffin)",
    tiffinDesc: "কিচেন ও ৩-দিনের ট্রায়াল পরিচালনা করুন",
    adminTitle: "অ্যাডমিন কনসোল",
    adminDesc: "অ্যাডমিন অ্যাক্সেস সার্ভার থেকে যাচাই হয়।",
    openAdmin: "অ্যাডমিন খুলুন",
    signingOut: "লগআউট হচ্ছে...",
    signOutBtn: "সেশন শেষ করুন (Exit)",
    fullLogin: "সম্পূর্ণ লগইন পেজ খুলুন",
    close: "বন্ধ করুন",
  },
  ta: {
    home: "முகப்பு",
    listProperty: "அறை சேர்க்க",
    tiffin: "டிபன்",
    depositShield: "டெபாசிட் பாதுகாப்பு",
    admin: "நிர்வாகம்",
    rolePrefix: "பங்கு",
    switchRole: "பங்கு / உள்நுழைவு",
    exit: "வெளியேறு",
    modalTitle: "சரிபார்க்கப்பட்ட உள்நுழைவு",
    modalDesc: "பாதுகாப்பான அமர்விற்கு உள்நுழையவும். பங்கு சர்வரால் சரிபார்க்கப்படும்.",
    activeSession: "செயலில் உள்ள கணக்கு",
    tenantTitle: "வாடகைதாரர் (Tenant)",
    tenantDesc: "அறைகள், டிபன் & டெபாசிட் பாதுகாப்பு",
    ownerTitle: "உரிமையாளர் (Owner)",
    ownerDesc: "நேரடி உரிமையாளர் உள்நுழைவு & பட்டியல்",
    tiffinTitle: "டிபன் சேவை (Tiffin)",
    tiffinDesc: "சமையலறை & 3-நாள் சோதனை நிர்வாகம்",
    adminTitle: "நிர்வாகக் குழு",
    adminDesc: "நிர்வாக அணுகல் சர்வரால் சரிபார்க்கப்படும்.",
    openAdmin: "நிர்வாகத்தைத் திற",
    signingOut: "வெளியேறுகிறது...",
    signOutBtn: "வெளியேறு (Exit)",
    fullLogin: "முழு உள்நுழைவுப் பக்கம்",
    close: "மூடு",
  },
  te: {
    home: "హోమ్",
    listProperty: "గది జాబితా",
    tiffin: "టిఫిన్",
    depositShield: "డిపాజిట్ రక్షణ",
    admin: "అడ్మిన్",
    rolePrefix: "పాత్ర",
    switchRole: "పాత్ర / లాగిన్",
    exit: "నిష్క్రమించు",
    modalTitle: "ధృవీకరించబడిన లాగిన్ & ఖాతా",
    modalDesc: "సురక్షిత సెషన్ కోసం లాగిన్ అవ్వండి. పాత్ర సర్వర్ ద్వారా ధృవీకరించబడుతుంది.",
    activeSession: "యాక్టివ్ సెషన్",
    tenantTitle: "అద్దెదారు (Tenant)",
    tenantDesc: "గదులు, టిఫిన్ & డిపాజిట్ రక్షణ చూడండి",
    ownerTitle: "యజమాని (Owner)",
    ownerDesc: "నేరుగా యజమాని లాగిన్ & గది జాబితా",
    tiffinTitle: "టిఫిన్ సర్వీస్ (Tiffin)",
    tiffinDesc: "వంటగది & 3-రోజుల ట్రయల్ నిర్వహణ",
    adminTitle: "అడ్మిన్ కన్సోల్",
    adminDesc: "అడ్మిన్ యాక్సెస్ సర్వర్ ద్వారా ధృవీకరించబడుతుంది.",
    openAdmin: "అడ్మిన్ తెరవండి",
    signingOut: "లాగ్ అవుట్ అవుతోంది...",
    signOutBtn: "లాగ్ అవుట్ (Exit)",
    fullLogin: "పూర్తి లాగిన్ పేజీ తెరవండి",
    close: "మూసివేయి",
  },
  kn: {
    home: "ಮುಖಪುಟ",
    listProperty: "ರೂಮ್ ಸೇರಿಸಿ",
    tiffin: "ಟಿಫಿನ್",
    depositShield: "ಠೇವಣಿ ಸುರಕ್ಷತೆ",
    admin: "ಅಡ್ಮಿನ್",
    rolePrefix: "ಪಾತ್ರ",
    switchRole: "ಪಾತ್ರ / ಲಾಗಿನ್",
    exit: "ಹೊರಬನ್ನಿ",
    modalTitle: "ದೃಢೀಕೃತ ಲಾಗಿನ್ ಮತ್ತು ಖಾತೆ",
    modalDesc: "ಸುರಕ್ಷಿತ ಸೆಷನ್‌ಗಾಗಿ ಲಾಗಿನ್ ಮಾಡಿ. ಪಾತ್ರವನ್ನು ಸರ್ವರ್ ಪರಿಶೀಲಿಸುತ್ತದೆ.",
    activeSession: "ಸಕ್ರಿಯ ಖಾತೆ",
    tenantTitle: "ಬಾಡಿಗೆದಾರರು (Tenant)",
    tenantDesc: "ರೂಮ್‌ಗಳು, ಟಿಫಿನ್ & ಠೇವಣಿ ಸುರಕ್ಷತೆ ನೋಡಿ",
    ownerTitle: "ಮಾಲೀಕರು (Owner)",
    ownerDesc: "ನೇರ ಮಾಲೀಕರ ಲಾಗಿನ್ & ರೂಮ್ ಲಿಸ್ಟಿಂಗ್",
    tiffinTitle: "ಟಿಫಿನ್ ಸೇವೆ (Tiffin)",
    tiffinDesc: "ಅಡುಗೆಮನೆ & 3-ದಿನದ ಟ್ರಯಲ್ ನಿರ್ವಹಿಸಿ",
    adminTitle: "ಅಡ್ಮಿನ್ ಕನ್ಸೋಲ್",
    adminDesc: "ಅಡ್ಮಿನ್ ಪ್ರವೇಶವನ್ನು ಸರ್ವರ್ ಪರಿಶೀಲಿಸುತ್ತದೆ.",
    openAdmin: "ಅಡ್ಮಿನ್ ತೆರೆಯಿರಿ",
    signingOut: "ಲಾಗ್ ಔಟ್ ಆಗುತ್ತಿದೆ...",
    signOutBtn: "ಲಾಗ್ ಔಟ್ (Exit)",
    fullLogin: "ಪೂರ್ಣ ಲಾಗಿನ್ ಪುಟ ತೆರೆಯಿರಿ",
    close: "ಮುಚ್ಚಿ",
  },
};

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: string;
}

interface AuthSessionResponse {
  user?: SessionUser | null;
}

interface LangContextShape {
  lang?: unknown;
  setLang?: unknown;
  t?: unknown;
}

function getDictValue(t: unknown, key: string): string | undefined {
  if (!t || typeof t !== "object") return undefined;
  const record = t as Record<string, unknown>;
  const val = record[key];
  return typeof val === "string" ? val : undefined;
}

function normalizeRole(raw: unknown): VerifiedRole {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned === "tenant" ||
    cleaned === "owner" ||
    cleaned === "tiffin" ||
    cleaned === "admin"
  ) {
    return cleaned;
  }
  return "";
}

function resolveLang(raw: unknown): SupportedLang {
  if (typeof raw !== "string") return "en";
  const code = raw.trim().toLowerCase().slice(0, 2) as SupportedLang;
  return code in NAV_COPY ? code : "en";
}

function NavbarInner() {
  const pathname = usePathname();
  const router = useRouter();
  const ctx = useLang() as unknown as LangContextShape;

  const currentLang = resolveLang(ctx?.lang);
  const copy = NAV_COPY[currentLang];
  const dict = ctx?.t;

  const [role, setRole] = useState<VerifiedRole>("");
  const [userName, setUserName] = useState<string>("");
  const [mounted, setMounted] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [signingOut, setSigningOut] = useState<boolean>(false);

  const navItems = [
    { href: "/", label: copy.home },
    { href: "/owner/list", label: copy.listProperty },
    { href: "/tiffin", label: copy.tiffin },
    { href: "/vault", label: copy.depositShield },
    { href: "/admin", label: copy.admin },
  ];

  const syncSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as AuthSessionResponse;
      const verified = normalizeRole(data.user?.role);
      setRole(verified);
      setUserName(typeof data.user?.name === "string" ? data.user.name : "");
    } catch (error) {
      console.error("[Navbar] Failed to verify auth session:", error);
      setRole("");
      setUserName("");
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    void syncSession();

    const handleAuthChange = () => {
      void syncSession();
    };

    window.addEventListener("sahithikana-auth-change", handleAuthChange);
    return () => {
      window.removeEventListener("sahithikana-auth-change", handleAuthChange);
    };
  }, [syncSession]);

  const handleOpenLoginWithRole = (selectedRole: "tenant" | "owner" | "tiffin") => {
    setModalOpen(false);
    router.push(`/login?role=${selectedRole}`);
  };

  const handleOpenAdmin = () => {
    setModalOpen(false);
    router.push("/admin");
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth", {
        method: "DELETE",
        credentials: "include",
      });
      setRole("");
      setUserName("");
      setModalOpen(false);
      window.dispatchEvent(new Event("sahithikana-auth-change"));
      router.refresh();
    } catch (error) {
      console.error("[Navbar] Failed to sign out:", error);
    } finally {
      setSigningOut(false);
    }
  };

  const handleLanguageChange = (nextLang: string) => {
    if (typeof ctx?.setLang === "function") {
      (ctx.setLang as (code: string) => void)(nextLang);
    }
  };

  const tagline = getDictValue(dict, "tagline");
  const roleButtonText = role
    ? `${copy.rolePrefix}: ${role.toUpperCase()}`
    : copy.switchRole;

  const modalNode =
    mounted && modalOpen ? (
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 2147483647,
          overflowY: "auto",
          backgroundColor: "rgba(15, 23, 42, 0.72)",
          padding: "24px 12px",
        }}
      >
        <div
          style={{
            margin: "0 auto",
            width: "100%",
            maxWidth: "448px",
          }}
          className="rounded-2xl border-2 border-orange-300 bg-white p-5 sm:p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                SahiThikana Access
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                {copy.modalTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-600">{copy.modalDesc}</p>
              {userName && role && (
                <p className="mt-1.5 text-xs font-semibold text-teal-800">
                  {copy.activeSession}: {userName} ({role.toUpperCase()})
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="shrink-0 rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleOpenLoginWithRole("tenant")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                role === "tenant"
                  ? "border-orange-500 bg-orange-50 text-orange-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <div className="text-sm font-bold">{copy.tenantTitle}</div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                {copy.tenantDesc}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleOpenLoginWithRole("owner")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                role === "owner"
                  ? "border-orange-500 bg-orange-50 text-orange-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <div className="text-sm font-bold">{copy.ownerTitle}</div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                {copy.ownerDesc}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleOpenLoginWithRole("tiffin")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                role === "tiffin"
                  ? "border-orange-500 bg-orange-50 text-orange-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <div className="text-sm font-bold">{copy.tiffinTitle}</div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                {copy.tiffinDesc}
              </div>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-orange-950">
                {copy.adminTitle}
              </div>
              <div className="text-[11px] text-slate-600">{copy.adminDesc}</div>
            </div>
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="shrink-0 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
            >
              {copy.openAdmin}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {role ? (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => {
                  void handleSignOut();
                }}
                className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                {signingOut ? copy.signingOut : copy.signOutBtn}
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                {copy.fullLogin}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/" className="flex items-center">
            <BrandLogo subtitle={tagline} />
          </Link>

          <nav className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : Boolean(pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isActive
                      ? "rounded-md bg-orange-600 px-2.5 py-1 text-white"
                      : "rounded-md px-2.5 py-1 text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitcherBar
            value={currentLang}
            onChange={handleLanguageChange}
          />

          <button
            type="button"
            onClick={() => {
              void syncSession();
              setModalOpen(true);
            }}
            className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600 cursor-pointer"
          >
            {roleButtonText}
          </button>

          {role && (
            <button
              type="button"
              disabled={signingOut}
              onClick={() => {
                void handleSignOut();
              }}
              className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-100 cursor-pointer"
            >
              {copy.exit}
            </button>
          )}
        </div>
      </div>

      {mounted && modalNode ? createPortal(modalNode, document.body) : null}
    </>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-orange-200 bg-white/95 backdrop-blur">
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <span className="text-lg font-bold tracking-tight text-orange-600">
              SahiThikana
            </span>
          </div>
        }
      >
        <NavbarInner />
      </Suspense>
    </header>
  );
}