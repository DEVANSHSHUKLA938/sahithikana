import crypto from "crypto";

export interface UploadProgressState {
  progress: number;
  retryCount: number;
  canRetry: boolean;
  lastError: string;
}

export type CloudinaryResourceType = "image" | "video" | "raw";

export interface DestroyAssetResult {
  ok: boolean;
  result?: string;
  reason?: string;
}

export function createInitialUploadProgress(): UploadProgressState {
  return {
    progress: 0,
    retryCount: 0,
    canRetry: false,
    lastError: "",
  };
}

function stripTransformationPrefix(pathAfterUpload: string): string {
  const parts = pathAfterUpload.split("/").filter(Boolean);
  if (parts.length === 0) return "";

  let index = 0;
  if (/^v\d+$/.test(parts[index])) {
    index += 1;
  }

  while (index < parts.length - 1) {
    const seg = parts[index];
    const looksLikeTransform =
      seg.includes(",") ||
      /^[a-z]{1,3}_[^/]+$/i.test(seg) ||
      /^f_[a-z0-9]+$/i.test(seg) ||
      /^q_[a-z0-9]+$/i.test(seg);
    if (!looksLikeTransform) break;
    index += 1;
    if (index < parts.length && /^v\d+$/.test(parts[index])) {
      index += 1;
    }
  }

  return parts.slice(index).join("/");
}

export function extractCloudinaryPublicId(
  urlOrId: string | null | undefined
): string | null {
  if (!urlOrId || typeof urlOrId !== "string") return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    const cleanedId = trimmed.replace(/^\/+|\/+$/g, "").replace(/\.[^/.]+$/, "");
    return cleanedId || null;
  }

  try {
    const parsed = new URL(trimmed);
    const uploadMarker = "/upload/";
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx === -1) return null;

    const rawAfterUpload = parsed.pathname.slice(idx + uploadMarker.length);
    const normalizedPath = stripTransformationPrefix(rawAfterUpload);
    const withoutExt = normalizedPath.replace(/\.[^/.]+$/, "");
    return withoutExt || null;
  } catch {
    return null;
  }
}

export async function destroyCloudinaryAsset(
  publicIdOrUrl: string | null | undefined,
  resourceType: CloudinaryResourceType = "video"
): Promise<DestroyAssetResult> {
  const publicId = extractCloudinaryPublicId(publicIdOrUrl);
  if (!publicId) {
    return { ok: false, reason: "Missing or invalid Cloudinary public_id." };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return { ok: false, reason: "Cloudinary credentials not configured." };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signaturePayload = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(signaturePayload)
    .digest("hex");

  const formData = new URLSearchParams();
  formData.set("public_id", publicId);
  formData.set("timestamp", String(timestamp));
  formData.set("api_key", apiKey);
  formData.set("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/${resourceType}/destroy`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: `Cloudinary destroy failed (${res.status}).`,
      };
    }

    const json = (await res.json().catch(() => ({}))) as { result?: string };
    const resultStatus = typeof json.result === "string" ? json.result : "";

    if (resultStatus === "ok" || resultStatus === "not found") {
      return { ok: true, result: resultStatus };
    }

    return {
      ok: false,
      result: resultStatus,
      reason: `Unexpected Cloudinary destroy result: ${resultStatus || "unknown"}.`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Network error while destroying asset.";
    console.error("[destroyCloudinaryAsset] Failed:", err);
    return { ok: false, reason: message };
  }
}