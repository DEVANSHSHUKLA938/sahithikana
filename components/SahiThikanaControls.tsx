"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLang } from "@/components/LangContext";
import type { LangCode } from "@/i18n/dictionaries";
import { type LangPack, type SupportedLang } from "@/lib/i18nAll7";
import {
  extractSpokenAmount,
  getLangPack,
  normalizeLang,
} from "@/lib/langClient";
import {
  prepareVideoUpload,
  runWithUploadRecovery,
  type UploadPhase,
} from "@/lib/uploadState";
import {
  getEmptyStateMessage,
  isDuplicateListing,
  isAdminUser,
  type SessionLike,
} from "@/lib/guards";

export interface UseSahiThikanaUiReturn {
  lang: SupportedLang;
  setLang: (nextLang: string) => void;
  setLanguage: (nextLang: string) => void;
  pack: LangPack;
  uploadPhase: UploadPhase;
  uploadMessage: string;
  isUploading: boolean;
  validateAndSetVideo: (file: File | null | undefined) => boolean;
  executeVideoUpload: <T>(
    file: File | null | undefined,
    task: () => Promise<T>
  ) => Promise<T | undefined>;
  resetUploadState: () => void;
  parseAmountFromVoice: (transcript: string, fallback: number) => number;
  checkDuplicate: (
    existing: Array<{ title?: string; kitchenName?: string; city?: string }>,
    title: string,
    city: string
  ) => boolean;
  emptyStateText: (entity: "room" | "tiffin", cityFilter?: string) => string;
  canAccessAdmin: boolean;
}

export function useSahiThikanaUi(
  initialLang?: string | null,
  session?: SessionLike | null
): UseSahiThikanaUiReturn {
  const { lang: contextLang, setLang: setContextLang } = useLang();
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>("idle");
  const [uploadMessage, setUploadMessage] = useState<string>("");

  useEffect(() => {
    if (initialLang) {
      const normalized = normalizeLang(initialLang);
      if (normalized !== normalizeLang(contextLang)) {
        setContextLang(normalized as LangCode);
      }
    }
  }, [initialLang, contextLang, setContextLang]);

  const lang = normalizeLang(contextLang);

  const setLanguage = useCallback(
    (nextLang: string) => {
      setContextLang(normalizeLang(nextLang) as LangCode);
    },
    [setContextLang]
  );

  const pack = useMemo<LangPack>(() => getLangPack(lang), [lang]);

  const resetUploadState = useCallback(() => {
    setUploadPhase("idle");
    setUploadMessage("");
  }, []);

  const validateAndSetVideo = useCallback(
    (file: File | null | undefined): boolean => {
      const check = prepareVideoUpload(file);
      if (!check.valid) {
        setUploadPhase("invalid");
        setUploadMessage(check.error || "Please select a valid video under 100 MB.");
        return false;
      }
      setUploadPhase("idle");
      setUploadMessage("Video validated (under 100 MB).");
      return true;
    },
    []
  );

  const executeVideoUpload = useCallback(
    async <T,>(
      file: File | null | undefined,
      task: () => Promise<T>
    ): Promise<T | undefined> => {
      const result = await runWithUploadRecovery<T>(
        file,
        (phase, message) => {
          setUploadPhase(phase);
          if (typeof message === "string") {
            setUploadMessage(message);
          }
        },
        task
      );
      if (!result.ok) {
        return undefined;
      }
      return result.data;
    },
    []
  );

  const parseAmountFromVoice = useCallback(
    (transcript: string, fallback: number): number => {
      return extractSpokenAmount(transcript, fallback);
    },
    []
  );

  const checkDuplicate = useCallback(
    (
      existing: Array<{ title?: string; kitchenName?: string; city?: string }>,
      title: string,
      city: string
    ): boolean => {
      return isDuplicateListing(existing, title, city);
    },
    []
  );

  const emptyStateText = useCallback(
    (entity: "room" | "tiffin", cityFilter?: string): string => {
      return getEmptyStateMessage(entity, cityFilter);
    },
    []
  );

  const canAccessAdmin = useMemo(() => isAdminUser(session), [session]);

  return {
    lang,
    setLang: setLanguage,
    setLanguage,
    pack,
    uploadPhase,
    uploadMessage,
    isUploading: uploadPhase === "uploading",
    validateAndSetVideo,
    executeVideoUpload,
    resetUploadState,
    parseAmountFromVoice,
    checkDuplicate,
    emptyStateText,
    canAccessAdmin,
  };
}

export interface LanguageSwitcherBarProps {
  value: string;
  onChange: (next: SupportedLang) => void;
}

const LANGUAGE_OPTIONS: Array<{ code: SupportedLang; label: string }> = [
  { code: "en", label: "EN" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
  { code: "bn", label: "বাংলা" },
  { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" },
  { code: "kn", label: "ಕನ್ನಡ" },
];

export function LanguageSwitcherBar({
  value,
  onChange,
}: LanguageSwitcherBarProps) {
  const active = normalizeLang(value);

  return (
    <div
      role="group"
      aria-label="Language Selector"
      className="flex flex-wrap items-center gap-1.5"
    >
      {LANGUAGE_OPTIONS.map((item) => {
        const isSelected = active === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => onChange(item.code)}
            className={
              isSelected
                ? "px-2.5 py-1 rounded-lg text-xs font-extrabold bg-teal-800 text-white cursor-pointer"
                : "px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
            }
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}