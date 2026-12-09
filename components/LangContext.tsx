"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { DICTIONARY, LangCode, TranslationBundle } from "@/i18n/dictionaries";

interface LangContextType {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: TranslationBundle;
}

const LangContext = createContext<LangContextType>({
  lang: "hi",
  setLang: () => {},
  t: DICTIONARY.hi,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("hi");

  useEffect(() => {
    const saved = window.localStorage.getItem("sahithikana_lang") as LangCode | null;
    if (saved && DICTIONARY[saved]) setLangState(saved);
  }, []);

  function setLang(code: LangCode) {
    setLangState(code);
    window.localStorage.setItem("sahithikana_lang", code);
  }

  return (
    <LangContext.Provider value={{ lang, setLang, t: DICTIONARY[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
