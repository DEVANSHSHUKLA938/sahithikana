import { validateVideoFile } from "@/lib/videoValidation";

export type UploadPhase = "idle" | "invalid" | "uploading" | "error" | "success";

export interface UploadResult<T = unknown> {
  ok: boolean;
  phase: UploadPhase;
  data?: T;
  error?: string;
}

export function prepareVideoUpload(
  file: File | null | undefined
): { valid: boolean; error?: string } {
  const check = validateVideoFile(file);
  if (!check.ok) {
    return { valid: false, error: check.error || "Invalid video file." };
  }
  return { valid: true };
}

export async function runWithUploadRecovery<T>(
  file: File | null | undefined,
  onPhaseChange: (phase: UploadPhase, message?: string) => void,
  task: () => Promise<T>
): Promise<UploadResult<T>> {
  const prep = prepareVideoUpload(file);
  if (!prep.valid) {
    const errMsg = prep.error || "Invalid video file.";
    onPhaseChange("invalid", errMsg);
    return { ok: false, phase: "invalid", error: errMsg };
  }

  onPhaseChange("uploading", "Uploading...");
  try {
    const data = await task();
    onPhaseChange("success", "Completed successfully.");
    return { ok: true, phase: "success", data };
  } catch (err) {
    const errMsg =
      err instanceof Error && err.message
        ? err.message
        : "Upload failed. Please check connection and retry.";
    onPhaseChange("error", errMsg);
    return { ok: false, phase: "error", error: errMsg };
  } finally {
    onPhaseChange("idle");
  }
}
