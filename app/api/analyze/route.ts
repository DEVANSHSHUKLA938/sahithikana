import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { connectDB } from "@/lib/mongodb";
import cloudinary from "@/lib/cloudinary";
import Agreement from "@/models/Agreement";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

async function analyzeWithFallback(
  base64Data: string,
  mimeType: string,
  prompt: string
) {
  let lastError: unknown = null;

  for (const modelName of FALLBACK_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              inlineData: {
                data: base64Data,
                mimeType,
              },
            },
            prompt,
          ],
          config: {
            responseMimeType: "application/json",
          },
        });
        return response;
      } catch (err: unknown) {
        lastError = err;
        const errMsg = err instanceof Error ? err.message : String(err);
        const isBusy =
          errMsg.includes("503") ||
          errMsg.includes("UNAVAILABLE") ||
          errMsg.includes("high demand") ||
          errMsg.includes("429");

        if (isBusy && attempt === 1) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          continue;
        }
        // Switch immediately to the next model if this model is busy
        if (isBusy) break;
        throw err;
      }
    }
  }

  throw new Error(
    lastError instanceof Error &&
    (lastError.message.includes("503") ||
      lastError.message.includes("high demand"))
      ? "All AI models are temporarily busy due to high traffic. Please try again in 10 seconds."
      : "Failed to analyze agreement with AI."
  );
}

export async function GET() {
  try {
    await connectDB();
    const agreements = await Agreement.find().sort({ createdAt: -1 }).limit(10);
    return NextResponse.json({ success: true, agreements });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch history.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file uploaded." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = buffer.toString("base64");
    const mimeType = file.type || "application/pdf";

    // 1. Upload document to Cloudinary via Base64 data URI
    let fileUrl = "https://cloudinary.com";
    try {
      const dataUri = `data:${mimeType};base64,${base64Data}`;
      const uploadResult = await cloudinary.uploader.upload(dataUri, {
        folder: "sahithikana_agreements",
        resource_type: "auto",
        timeout: 120000,
      });
      fileUrl = uploadResult.secure_url;
    } catch (uploadError) {
      console.error("Cloudinary upload skipped due to timeout:", uploadError);
    }

    // 2. Analyze rent agreement with Gemini AI (with automatic model fallback)
    const prompt = `You are an expert Indian rental law advisor for "SahiThikana". Analyze this rent agreement document carefully for a tenant in India.
Return ONLY valid JSON with this exact structure:
{
  "safetyScore": 75,
  "summary": "A clear 2-3 sentence overview in plain English explaining whether this agreement is fair or risky for the tenant.",
  "rentDetails": {
    "monthlyRent": "e.g. ₹12,000/month or Not mentioned",
    "securityDeposit": "e.g. ₹24,000 (2 months) or Not mentioned",
    "lockInPeriod": "e.g. 6 months or None",
    "noticePeriod": "e.g. 1 month or Not mentioned",
    "rentIncrement": "e.g. 5% yearly or Not mentioned"
  },
  "redFlags": [
    {
      "title": "Short issue title (e.g. Unfair Security Deposit Deduction)",
      "severity": "High",
      "explanation": "Clear explanation in plain English of why this clause could negatively affect the tenant."
    }
  ],
  "goodClauses": [
    "List of tenant-friendly or fair clauses found in the agreement"
  ]
}`;

    const response = await analyzeWithFallback(base64Data, mimeType, prompt);
    const rawText = (response.text || "{}")
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const analysis = JSON.parse(rawText);

    // 3. Save analysis report to MongoDB
    await connectDB();
    const savedAgreement = await Agreement.create({
      fileName: file.name,
      fileUrl,
      safetyScore: analysis.safetyScore ?? 50,
      summary: analysis.summary || "Analysis completed.",
      rentDetails: analysis.rentDetails || {},
      redFlags: analysis.redFlags || [],
      goodClauses: analysis.goodClauses || [],
    });

    return NextResponse.json({
      success: true,
      agreement: savedAgreement,
    });
  } catch (error: unknown) {
    console.error("SahiThikana Analyze Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze the rent agreement.";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}