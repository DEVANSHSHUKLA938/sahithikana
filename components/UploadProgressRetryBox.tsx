"use client";

import React from "react";

export interface UploadProgressRetryBoxProps {
  progress?: number;
  isUploading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void | Promise<void>;
  fileName?: string | null;
}

export default function UploadProgressRetryBox({
  progress = 0,
  isUploading = false,
  errorMessage = null,
  onRetry,
  fileName = null,
}: UploadProgressRetryBoxProps) {
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));

  if (!isUploading && !errorMessage && clampedProgress === 0) {
    return null;
  }

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex items-center justify-between gap-2 font-medium text-slate-800">
        <span className="truncate">
          {fileName ? `Upload: ${fileName}` : "Media Upload Status"}
        </span>
        <span>{clampedProgress}%</span>
      </div>

      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={
            errorMessage
              ? "h-full bg-red-600 transition-all duration-200"
              : "h-full bg-emerald-600 transition-all duration-200"
          }
          style={{ width: `${clampedProgress}%` }}
        />
      </div>

      {isUploading && !errorMessage && (
        <p className="mt-2 text-xs text-slate-600">
          Uploading media ({clampedProgress}%)... please wait.
        </p>
      )}

      {errorMessage && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-red-700">{errorMessage}</p>
          {typeof onRetry === "function" && (
            <button
              type="button"
              onClick={() => void onRetry()}
              className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry Upload
            </button>
          )}
        </div>
      )}
    </div>
  );
}
