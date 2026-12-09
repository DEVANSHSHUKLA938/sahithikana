"use client";
import { validateVideoFile } from "@/lib/videoValidation";
import { useEffect, useState } from "react";
import VoiceInput from "@/components/VoiceInput";
import { useLang } from "@/components/LangContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";

interface VaultProof {
  _id: string;
  tenantName: string;
  tenantPhone: string;
  propertyTitle: string;
  videoUrl: string;
  notes?: string;
  lockedAt: string;
}

export default function SabootVaultPage() {
  const { t } = useLang();
  const [tenantName, setTenantName] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [propertyTitle, setPropertyTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [locking, setLocking] = useState(false);
  const [proofs, setProofs] = useState<VaultProof[]>([]);

  async function loadProofs() {
    try {
      const res = await fetch("/api/vault");
      const data = await res.json();
      setProofs(Array.isArray(data.proofs) ? data.proofs : []);
    } catch {
      setProofs([]);
    }
  }

  useEffect(() => { loadProofs(); }, []);

  async function handleLockProof(e: React.FormEvent) {
    e.preventDefault();
    const vCheck = validateVideoFile(videoFile); if (!vCheck.ok) { setStatus(vCheck.error || "Invalid video"); return; }
    setLocking(true);
    try {
      setStatus("1/3...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "sahithikana_vault" }),
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "Sign failed");

      setStatus("2/3...");
      const fd = new FormData();
      fd.append("file", videoFile as File);
      fd.append("api_key", signData.apiKey);
      fd.append("timestamp", String(signData.timestamp));
      fd.append("signature", signData.signature);
      fd.append("folder", signData.folder);

      const upRes = await fetch("https://api.cloudinary.com/v1_1/" + signData.cloudName + "/video/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.secure_url) throw new Error("Upload failed");

      setStatus("3/3...");
      const saveRes = await fetch("/api/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantName, tenantPhone, propertyTitle, videoUrl: upData.secure_url, videoPublicId: upData.public_id, notes }),
      });
      if (!saveRes.ok) throw new Error("Failed to lock proof");

      setStatus("✓");
      setPropertyTitle("");
      setNotes("");
      setVideoFile(null);
      loadProofs();
    } catch (err: unknown) {
      setStatus("Error: " + (err instanceof Error ? err.message : "Failed"));
    } finally {
      setLocking(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-sky-900 to-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-sky-200 text-xs font-bold mb-2">
          {t.vaultBadge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{t.vaultTitle}</h1>
        <p className="text-xs sm:text-sm text-sky-100 mt-1.5 leading-relaxed">{t.vaultSub}</p>
      </div>

      <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-xs">
        <form onSubmit={handleLockProof} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <VoiceInput required label={t.vaultNameLabel} voicePrompt={t.vaultNameVoice} value={tenantName} onChangeValue={setTenantName} />
            <VoiceInput required type="tel" label={t.vaultPhoneLabel} voicePrompt={t.vaultPhoneVoice} value={tenantPhone} onChangeValue={setTenantPhone} />
          </div>
          <VoiceInput required label={t.vaultRoomLabel} voicePrompt={t.vaultRoomVoice} value={propertyTitle} onChangeValue={setPropertyTitle} />
          <VoiceInput label={t.vaultNotesLabel} voicePrompt={t.vaultNotesVoice} value={notes} onChangeValue={setNotes} />

          <div className="bg-sky-50 border-2 border-dashed border-sky-400 rounded-2xl p-4">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">{t.vaultVideoLabel}</label>
            <input required type="file" accept="video/*" capture="environment" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-900 font-medium file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-800 file:text-white cursor-pointer" />
          </div>

          {status && <div className="text-sm font-bold text-sky-950 bg-sky-50 border-2 border-sky-300 rounded-xl p-3.5">{status}</div>}

          <button type="submit" disabled={locking || !videoFile} className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-3.5 rounded-xl text-sm shadow-sm transition">
            {locking ? "..." : t.vaultSubmitBtn}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">{t.vaultRecordsTitle} ({proofs.length})</h2>
        {proofs.map((p) => (
          <div key={p._id} className="bg-white border-2 border-emerald-200 rounded-2xl p-5 shadow-xs space-y-1.5">
            <div className="inline-block text-xs font-extrabold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              🔒 {new Date(p.lockedAt).toLocaleString("en-IN")}
            </div>
            <div className="font-extrabold text-slate-900 text-base pt-1">{p.propertyTitle}</div>
            <div className="text-xs font-semibold text-slate-600">{p.tenantName}</div>
            {p.notes && <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg">{p.notes}</div>}
            <div className="pt-2 flex flex-wrap gap-2.5">
              <a href={p.videoUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl">{t.vaultWatchBtn}</a>
              <a href={buildWhatsAppLink(undefined, "SahiThikana Move-In Evidence Locked: " + p.propertyTitle + " | " + p.videoUrl)} target="_blank" rel="noopener noreferrer" className="text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl">{t.vaultShareBtn}</a>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
