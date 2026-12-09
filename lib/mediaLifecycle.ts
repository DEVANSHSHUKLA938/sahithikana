import crypto from "crypto";

export interface UploadProgressState {
  progress: number;
  retryCount: number;
  canRetry: boolean;
  lastError: string;
}

export function createInitialUploadProgress(): UploadProgressState {
  return {
    progress: 0,
    retryCount: 0,
    canRetry: false,
    lastError: "",
  };
}

export function extractCloudinaryPublicId(urlOrId: string | null | undefined): string | null {
  if (!urlOrId || typeof urlOrId !== "string") return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return trimmed.replace(/\.[^/.]+$/, "");
  }

  try {
    const parsed = new URL(trimmed);
    const uploadMarker = "/upload/";
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx === -1) return null;

    let afterUpload = parsed.pathname.slice(idx + uploadMarker.length);
    afterUpload = afterUpload.replace(/^v\d+\//, "");
    const withoutExt = afterUpload.replace(/\.[^/.]+$/, "");
    return withoutExt || null;
  } catch {
    return null;
  }
}

export async function destroyCloudinaryAsset(
  publicIdOrUrl: string | null | undefined,
  resourceType: "image" | "video" | "raw" = "video"
): Promise<{ ok: boolean; reason?: string }> {
  const publicId = extractCloudinaryPublicId(publicIdOrUrl);
  if (!publicId) {
    return { ok: false, reason: "Missing or invalid Cloudinary public_id." };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return { ok: false, reason: "Cloudinary credentials not configured." };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBase = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(signatureBase).digest("hex");

  const formData = new URLSearchParams();
  formData.set("public_id", publicId);
  formData.set("timestamp", String(timestamp));
  formData.set("api_key", apiKey);
  formData.set("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
  });

  if (!res.ok) {
    return { ok: false, reason: `Cloudinary destroy failed (${res.status}).` };
  }

  return { ok: true };
}
