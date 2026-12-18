"use client";

import React, { useEffect, useRef, useState } from "react";
import { validateVideoFile } from "@/lib/videoValidation";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";

interface VaultProof {
  _id: string;
  tenantName: string;
  tenantPhone: string;
  propertyTitle: string;
  videoUrl: string;
  videoPublicId?: string;
  notes?: string;
  lockedAt: string;
}

export default function DepositShieldVaultPage() {
  const { t } = useLang();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tenantName, setTenantName] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [propertyTitle, setPropertyTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [locking, setLocking] = useState(false);
  const [loadingProofs, setLoadingProofs] = useState(false);
  const [proofs, setProofs] = useState<VaultProof[]>([]);

  async function loadProofs() {
    setLoadingProofs(true);
    try {
      const res = await fetch("/api/vault", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to fetch proofs (${res.status})`);
      }
      const data = (await res.json()) as { proofs?: VaultProof[] };
      setProofs(Array.isArray(data.proofs) ? data.proofs : []);
    } catch (err) {
      console.error("[DepositShieldVaultPage] Failed to load proofs:", err);
      setProofs([]);
    } finally {
      setLoadingProofs(false);
    }
  }

  useEffect(() => {
    void loadProofs();
  }, []);

  function resetFileInput() {
    setVideoFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleLockProof(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatus("");

    const vCheck = validateVideoFile(videoFile);
    if (!vCheck.ok) {
      const msg = vCheck.error || "Invalid video file selected.";
      setErrorMsg(msg);
      return;
    }

    setLocking(true);
    try {
      setStatus("1/3 — Preparing secure upload...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "sahithikana_vault" }),
      });
      const signData = (await signRes.json()) as {
        error?: string;
        apiKey?: string;
        timestamp?: number | string;
        signature?: string;
        folder?: string;
        cloudName?: string;
      };

      if (
        !signRes.ok ||
        !signData.apiKey ||
        !signData.timestamp ||
        !signData.signature ||
        !signData.cloudName
      ) {
        throw new Error(signData.error || "Failed to get upload signature.");
      }

      setStatus("2/3 — Uploading video proof...");
      const fd = new FormData();
      fd.append("file", videoFile as File);
      fd.append("api_key", signData.apiKey);
      fd.append("timestamp", String(signData.timestamp));
      fd.append("signature", signData.signature);
      fd.append("folder", signData.folder || "sahithikana_vault");

      const upRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/video/upload`,
        {
          method: "POST",
          body: fd,
        }
      );
      const upData = (await upRes.json()) as {
        secure_url?: string;
        public_id?: string;
        error?: { message?: string };
      };

      if (!upRes.ok || !upData.secure_url) {
        throw new Error(upData.error?.message || "Cloudinary video upload failed.");
      }

      setStatus("3/3 — Locking timestamped proof in Deposit Shield...");
      const saveRes = await fetch("/api/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantName: tenantName.trim(),
          tenantPhone: tenantPhone.trim(),
          propertyTitle: propertyTitle.trim(),
          videoUrl: upData.secure_url,
          videoPublicId: upData.public_id || "",
          notes: notes.trim(),
        }),
      });
      const saveData = (await saveRes.json()) as { error?: string };

      if (!saveRes.ok) {
        throw new Error(saveData.error || "Failed to save Deposit Shield proof.");
      }

      setStatus("✓ Proof locked successfully.");
      setPropertyTitle("");
      setNotes("");
      resetFileInput();
      await loadProofs();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to lock proof.";
      console.error("[DepositShieldVaultPage] Lock proof failed:", err);
      setStatus("");
      setErrorMsg(message);
    } finally {
      setLocking(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-sky-900 to-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-sky-200 text-xs font-bold mb-2">
          {t.vaultBadge || "Deposit Shield"}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {t.vaultTitle || "Deposit Shield Evidence Vault"}
        </h1>
        <p className="text-xs sm:text-sm text-sky-100 mt-1.5 leading-relaxed">
          {t.vaultSub ||
            "Record timestamped move-in walkthroughs and notes before paying any deposit."}
        </p>
      </div>

      <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs">
        <form onSubmit={handleLockProof} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput
              required
              label={t.vaultNameLabel}
              voicePrompt={t.vaultNameVoice}
              value={tenantName}
              onChangeValue={setTenantName}
            />
            <VoiceInput
              required
              type="tel"
              label={t.vaultPhoneLabel}
              voicePrompt={t.vaultPhoneVoice}
              value={tenantPhone}
              onChangeValue={setTenantPhone}
            />
          </div>

          <VoiceInput
            required
            label={t.vaultRoomLabel}
            voicePrompt={t.vaultRoomVoice}
            value={propertyTitle}
            onChangeValue={setPropertyTitle}
          />

          <VoiceInput
            label={t.vaultNotesLabel}
            voicePrompt={t.vaultNotesVoice}
            value={notes}
            onChangeValue={setNotes}
          />

          <div className="bg-sky-50 border-2 border-dashed border-sky-400 rounded-2xl p-4">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              {t.vaultVideoLabel}
            </label>
            <input
              ref={fileInputRef}
              required
              type="file"
              accept="video/*"
              capture="environment"
              onChange={(e) => {
                setErrorMsg("");
                setVideoFile(e.target.files?.[0] || null);
              }}
              className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-800 file:text-white cursor-pointer"
            />
          </div>

          {status && (
            <div className="text-sm font-bold text-sky-950 bg-sky-50 border-2 border-sky-300 rounded-xl p-3.5">
              {status}
            </div>
          )}

          {errorMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-red-900 bg-red-50 border-2 border-red-300 rounded-xl p-3.5">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg("")}
                className="text-xs font-extrabold underline text-red-800 hover:text-red-950 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={locking || !videoFile}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-3.5 rounded-xl text-sm shadow-sm transition cursor-pointer"
          >
            {locking ? status || "Locking..." : t.vaultSubmitBtn}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {t.vaultRecordsTitle} ({loadingProofs ? "..." : proofs.length})
        </h2>
        {!loadingProofs && proofs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-600">
            No move-in proofs locked yet. Upload a walkthrough video above to start your Deposit Shield record.
          </div>
        ) : (
          proofs.map((p) => (
            <div
              key={p._id}
              className="bg-white border-2 border-emerald-200 rounded-2xl p-5 shadow-xs space-y-1.5"
            >
              <div className="inline-block text-xs font-extrabold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                🔒 {new Date(p.lockedAt).toLocaleString("en-IN")}
              </div>
              <div className="font-extrabold text-slate-900 text-base pt-1">
                {p.propertyTitle}
              </div>
              <div className="text-xs font-semibold text-slate-600">
                {p.tenantName}
              </div>
              {p.notes && (
                <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg">
                  {p.notes}
                </div>
              )}
              <div className="pt-2 flex flex-wrap gap-2.5">
                <a
                  href={p.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl"
                >
                  {t.vaultWatchBtn}
                </a>
                <a
                  href={buildWhatsAppLink(
                    undefined,
                    `SahiThikana Deposit Shield Locked: ${p.propertyTitle} | ${p.videoUrl}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl"
                >
                  {t.vaultShareBtn}
                </a>
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}