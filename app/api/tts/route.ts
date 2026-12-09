import { NextResponse } from "next/server";

const ALLOWED_LANGS = new Set(["hi", "en", "mr", "bn", "ta", "te", "kn"]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const text = (searchParams.get("text") || "").trim().slice(0, 200);
    const rawLang = (searchParams.get("lang") || "hi").trim().toLowerCase();
    const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : "hi";

    if (!text) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    const ttsUrl =
      "https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" +
      encodeURIComponent(lang) +
      "&q=" +
      encodeURIComponent(text);

    const upstream = await fetch(ttsUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "TTS upstream unavailable" }, { status: 502 });
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "TTS failed" }, { status: 500 });
  }
}
