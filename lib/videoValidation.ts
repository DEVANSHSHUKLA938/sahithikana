export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export function validateVideoFile(
  file: File | null | undefined
): { ok: boolean; error?: string } {
  if (!file) {
    return { ok: false, error: "Please select or record a video file first." };
  }
  if (!file.type || !file.type.startsWith("video/")) {
    return { ok: false, error: "Only video files (MP4, MOV, WebM) are allowed." };
  }
  if (file.size <= 0) {
    return { ok: false, error: "Selected video file is empty." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { ok: false, error: "Video size must be 100 MB or smaller." };
  }
  return { ok: true };
}
