import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary credentials missing on server." },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const folder =
      typeof body.folder === "string" && body.folder.trim()
        ? body.folder.trim()
        : "sahithikana_uploads";

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = "folder=" + folder + "&timestamp=" + timestamp + apiSecret;
    const signature = crypto
      .createHash("sha1")
      .update(paramsToSign)
      .digest("hex");

    return NextResponse.json({
      signature,
      timestamp,
      cloudName,
      apiKey,
      folder,
    });
  } catch (error) {
    console.error("Upload Sign Error:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature." },
      { status: 500 }
    );
  }
}
