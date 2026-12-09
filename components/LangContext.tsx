"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { DICTIONARY, LangCode, TranslationBundle } from "@/i18n/dictionaries";

interface LangContextType {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: TranslationBundle;
}

const DEFAULT_LANG: LangCode = "en";

function normalizeCode(raw?: string | null): LangCode {
  if (!raw) return DEFAULT_LANG;
  const clean = raw.trim().toLowerCase().slice(0, 2) as LangCode;
  return clean in DICTIONARY ? clean : DEFAULT_LANG;
}

function getBundle(code: LangCode): TranslationBundle {
  return DICTIONARY[code] || DICTIONARY[DEFAULT_LANG] || Object.values(DICTIONARY)[0];
}

const LangContext = createContext<LangContextType>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  t: getBundle(DEFAULT_LANG),
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(DEFAULT_LANG);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sahithikana_lang");
      if (saved) {
        setLangState(normalizeCode(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = useCallback((code: LangCode) => {
    const next = normalizeCode(code);
    setLangState(next);
    try {
      window.localStorage.setItem("sahithikana_lang", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang, t: getBundle(lang) }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}