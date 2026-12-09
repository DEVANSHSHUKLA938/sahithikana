import { LANG_PACKS, type LangPack, type SupportedLang } from "@/lib/i18nAll7";
import { parseSpokenNumber } from "@/lib/voiceParser";

const SUPPORTED_CODES: SupportedLang[] = ["en", "hi", "mr", "bn", "ta", "te", "kn"];

export function normalizeLang(raw?: string | null): SupportedLang {
  const clean = (raw || "").trim().toLowerCase().slice(0, 2) as SupportedLang;
  return SUPPORTED_CODES.includes(clean) ? clean : "en";
}

export function getLangPack(raw?: string | null): LangPack {
  const code = normalizeLang(raw);
  return LANG_PACKS[code] || LANG_PACKS.en;
}

export function extractSpokenAmount(transcript: string, fallbackValue: number): number {
  const parsed = parseSpokenNumber(transcript);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return fallbackValue;
  }
  return parsed;
}
