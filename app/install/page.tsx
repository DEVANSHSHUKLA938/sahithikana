"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Smartphone,
  QrCode,
  Download,
  CheckCircle2,
  Share2,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const LIVE_URL = "https://sahithikana.vercel.app";

export default function InstallAppPage() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const autoTriggeredRef = useRef(false);

  async function triggerNativePrompt(promptEvent: BeforeInstallPromptEvent) {
    setInstalling(true);
    setStatusMsg("");
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setStatusMsg("SahiThikana installation accepted.");
      } else {
        setStatusMsg(
          "Install prompt was closed. Tap 'Install App Now' anytime to retry."
        );
      }
      setDeferredPrompt(null);
    } catch (err) {
      console.error("[InstallAppPage] Prompt error:", err);
      setStatusMsg(
        "Automatic prompt could not open. Use the browser menu steps below."
      );
    } finally {
      setInstalling(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
      );
    setIsInstalled(standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const installEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(installEvent);

      if (!standalone && !autoTriggeredRef.current) {
        autoTriggeredRef.current = true;
        void triggerNativePrompt(installEvent);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setStatusMsg("SahiThikana is now installed on your device.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleManualInstall() {
    if (!deferredPrompt) {
      setStatusMsg(
        "Browser did not expose an automatic prompt here. Follow the Add to Home Screen / Dock steps below."
      );
      return;
    }
    await triggerNativePrompt(deferredPrompt);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(LIVE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg(`Copy this link manually: ${LIVE_URL}`);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <section className="bg-gradient-to-r from-teal-900 to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 text-amber-200 px-3 py-1 rounded-full">
          <QrCode className="w-3.5 h-3.5" />
          QR & App Access
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-3">
          Install SahiThikana App
        </h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1.5">
          Website opens immediately on link or QR scan, with install prompt support where the browser allows it.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-300/40 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              App Already Installed
            </div>
          ) : (
            <button
              type="button"
              disabled={installing}
              onClick={() => {
                void handleManualInstall();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {installing ? "Opening Prompt..." : "Install App Now"}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              void handleCopyLink();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold px-4 py-2.5 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Live Link
              </>
            )}
          </button>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-teal-950 hover:bg-teal-50 text-xs sm:text-sm font-extrabold px-4 py-2.5 transition"
          >
            Sign In
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {statusMsg && (
          <p className="mt-4 text-xs sm:text-sm font-semibold text-amber-100 bg-black/20 rounded-xl px-3.5 py-2.5">
            {statusMsg}
          </p>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 text-teal-900 font-extrabold text-sm">
            <Smartphone className="w-4 h-4 text-teal-700" />
            Android & Chrome
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            1. Scan the QR code or open{" "}
            <span className="font-semibold text-slate-800">{LIVE_URL}</span> in
            Chrome.
            <br />
            2. Confirm the install prompt when shown, or tap{" "}
            <span className="font-semibold text-slate-800">Install App Now</span> /
            browser menu →{" "}
            <span className="font-semibold text-slate-800">
              Add to Home screen
            </span>
            .
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 text-teal-900 font-extrabold text-sm">
            <Share2 className="w-4 h-4 text-teal-700" />
            iPhone, iPad & Mac Safari
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            1. Open{" "}
            <span className="font-semibold text-slate-800">{LIVE_URL}</span> in
            Safari.
            <br />
            2. On iPhone/iPad, tap{" "}
            <span className="font-semibold text-slate-800">
              Share → Add to Home Screen
            </span>
            . On Mac Safari, use{" "}
            <span className="font-semibold text-slate-800">
              File → Add to Dock
            </span>
            .
          </p>
        </div>
      </section>
    </main>
  );
}