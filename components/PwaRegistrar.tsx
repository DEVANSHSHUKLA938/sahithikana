"use client";

import { useEffect } from "react";

export default function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    const registerSw = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((err) => {
          console.error("[PwaRegistrar] Service worker registration failed:", err);
        });
    };

    if (document.readyState === "complete") {
      registerSw();
      return;
    }

    window.addEventListener("load", registerSw, { once: true });
    return () => {
      window.removeEventListener("load", registerSw);
    };
  }, []);

  return null;
}