import { LANG_PACKS, type LangPack, type SupportedLang } from "@/lib/i18nAll7";
import { parseSpokenNumber } from "@/lib/voiceParser";

export const SUPPORTED_LANGS: readonly SupportedLang[] = [
  "en",
  "hi",
  "mr",
  "bn",
  "ta",
  "te",
  "kn",
];

export function isSupportedLang(value: string): value is SupportedLang {
  return (SUPPORTED_LANGS as readonly string[]).includes(value);
}

export function normalizeLang(raw?: string | null): SupportedLang {
  if (typeof raw !== "string") return "en";
  const primaryTag = raw.trim().toLowerCase().split(/[-_]/)[0] || "";
  const code = primaryTag.slice(0, 2);
  return isSupportedLang(code) ? code : "en";
}

export function getLangPack(raw?: string | null): LangPack {
  const code = normalizeLang(raw);
  return LANG_PACKS[code] ?? LANG_PACKS.en;
}

export function extractSpokenAmount(
  transcript: string,
  fallbackValue: number
): number {
  const safeFallback =
    typeof fallbackValue === "number" && Number.isFinite(fallbackValue)
      ? fallbackValue
      : 0;

  if (!transcript || typeof transcript !== "string") {
    return safeFallback;
  }

  const parsed = parseSpokenNumber(transcript);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return safeFallback;
  }

  return Math.round(parsed);
}