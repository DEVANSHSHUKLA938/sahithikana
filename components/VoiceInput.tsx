"use client";
import React, { useRef, useState } from "react";
import { useLang } from "@/components/LangContext";
import { getLocaleForLang } from "@/i18n/dictionaries";

interface VoiceInputProps {
  label: string;
  voicePrompt: string;
  value: string;
  onChangeValue: (val: string) => void;
  placeholder?: string;
  type?: "text" | "number" | "tel";
  required?: boolean;
}

function parseSpokenDigits(raw: string): string {
  const direct = raw.replace(/[^0-9]/g, "");
  if (direct.length > 0) return direct;

  const wordMap: Record<string, number> = {
    zero: 0, shunya: 0, "शून्य": 0,
    one: 1, ek: 1, "एक": 1,
    two: 2, do: 2, "दो": 2,
    three: 3, teen: 3, "तीन": 3,
    four: 4, char: 4, chaar: 4, "चार": 4,
    five: 5, panch: 5, paanch: 5, "पांच": 5, "पाँच": 5,
    six: 6, chhah: 6, che: 6, "छह": 6, "छः": 6,
    seven: 7, saat: 7, "सात": 7,
    eight: 8, aath: 8, "आठ": 8,
    nine: 9, nau: 9, "नौ": 9,
    ten: 10, das: 10, "दस": 10,
    hundred: 100, sau: 100, "सौ": 100,
    thousand: 1000, hazar: 1000, hazaar: 1000, "हजार": 1000, "हज़ार": 1000,
  };

  const tokens = raw.toLowerCase().split(/\s+/);
  let total = 0;
  let current = 0;
  let matched = false;

  for (const tok of tokens) {
    const val = wordMap[tok];
    if (val !== undefined) {
      matched = true;
      if (val === 100 || val === 1000) {
        current = (current || 1) * val;
        total += current;
        current = 0;
      } else {
        current += val;
      }
    }
  }
  total += current;
  return matched && total > 0 ? String(total) : raw;
}

export default function VoiceInput({
  label,
  voicePrompt,
  value,
  onChangeValue,
  placeholder,
  type = "text",
  required = false,
}: VoiceInputProps) {
  const { lang, t } = useLang();
  const [stage, setStage] = useState<"idle" | "speaking" | "listening">("idle");
  const [voiceNote, setVoiceNote] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function startListening() {
    if (typeof window === "undefined") return;

    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setStage("idle");
      setVoiceNote(t.voiceUnsupportedNote);
      return;
    }

    const activeLocale = getLocaleForLang(lang);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRec as any)();
      recognition.lang = activeLocale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      setStage("listening");
      setVoiceNote(t.voiceListeningNote);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const clean = transcript.trim();
        if (clean) {
          const finalVal = type === "number" || type === "tel" ? parseSpokenDigits(clean) : clean;
          onChangeValue(finalVal);
          setVoiceNote(t.voiceFilledPrefix + finalVal);
        }
      };

      recognition.onerror = () => {
        setStage("idle");
        setVoiceNote(t.voiceRetryNote);
      };

      recognition.onend = () => {
        setStage("idle");
      };

      recognition.start();
    } catch {
      setStage("idle");
    }
  }

  function speakWithBrowserFallback() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(voicePrompt);
      utterance.lang = getLocaleForLang(lang);
      utterance.rate = 0.92;
      utterance.onend = () => startListening();
      utterance.onerror = () => startListening();
      window.speechSynthesis.speak(utterance);
    } else {
      startListening();
    }
  }

  function handleMicClick() {
    if (typeof window === "undefined") return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setStage("speaking");
    setVoiceNote(t.voiceSpeakingNote);

    const audio = new Audio(
      "/api/tts?lang=" + encodeURIComponent(lang) + "&text=" + encodeURIComponent(voicePrompt)
    );
    audioRef.current = audio;

    audio.onended = () => {
      startListening();
    };

    audio.onerror = () => {
      speakWithBrowserFallback();
    };

    audio.play().catch(() => {
      speakWithBrowserFallback();
    });
  }

  return (
    <div>
      <label className="block text-xs font-bold text-slate-800 mb-1.5">{label}</label>
      <div className="flex items-stretch gap-2">
        <input
          required={required}
          type={type}
          value={value}
          onChange={(e) => onChangeValue(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 border-2 border-slate-300 focus:border-teal-600 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-medium bg-white"
        />
        <button
          type="button"
          onClick={handleMicClick}
          className={
            "px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 border-2 transition cursor-pointer " +
            (stage === "listening"
              ? "bg-red-600 text-white border-red-600 animate-pulse"
              : stage === "speaking"
              ? "bg-amber-500 text-white border-amber-500"
              : "bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-300")
          }
        >
          <span>🎤</span>
          <span>
            {stage === "listening"
              ? t.voiceBtnListening
              : stage === "speaking"
              ? t.voiceBtnSpeaking
              : t.voiceBtnIdle}
          </span>
        </button>
      </div>
      {voiceNote && (
        <div className="text-[11px] font-semibold text-teal-800 mt-1">{voiceNote}</div>
      )}
    </div>
  );
}
