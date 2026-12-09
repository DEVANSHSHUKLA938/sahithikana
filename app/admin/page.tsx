"use client";

import React, { useEffect, useState } from "react";

interface AdminOverviewData {
  properties: Record<string, unknown>[];
  tiffins: Record<string, unknown>[];
  proofs: Record<string, unknown>[];
}

export default function AdminControlPage() {
  const [data, setData] = useState<AdminOverviewData>({
    properties: [],
    tiffins: [],
    proofs: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function refresh() {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin", {
        cache: "no-store",
        credentials: "include",
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        properties?: Record<string, unknown>[];
        tiffins?: Record<string, unknown>[];
        proofs?: Record<string, unknown>[];
      };

      if (!res.ok) {
        setErrorMsg(json.error || `Could not load platform records (${res.status}).`);
        setData({ properties: [], tiffins: [], proofs: [] });
        return;
      }

      setData({
        properties: Array.isArray(json.properties) ? json.properties : [],
        tiffins: Array.isArray(json.tiffins) ? json.tiffins : [],
        proofs: Array.isArray(json.proofs) ? json.proofs : [],
      });
    } catch (err) {
      console.error("[AdminControlPage] Failed to load overview:", err);
      setErrorMsg("Could not load platform records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleDelete(type: "property" | "tiffin", id: string, label: string) {
    if (!id) return;
    if (!window.confirm(`Delete ${type}: "${label}" permanently?`)) {
      return;
    }

    setNotice("");
    setErrorMsg("");
    setBusyId(id);

    try {
      const res = await fetch(
        `/api/admin?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const payload = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setErrorMsg(payload.error || `Could not remove item (${res.status}).`);
        return;
      }

      setNotice("Removed successfully.");
      await refresh();
    } catch (err) {
      console.error("[AdminControlPage] Delete failed:", err);
      setErrorMsg("Network error while removing item.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-orange-600 px-3 py-1 rounded-full">
          Founder & Admin Control Center
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
          SahiThikana Platform Operations
        </h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1">
          Monitor and moderate live-video rooms, home-tiffin partners, and Saboot Vault locks.
        </p>

        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="bg-white/10 rounded-2xl p-4">
            <div className="text-xs text-teal-200">Listed Rooms</div>
            <div className="text-2xl font-extrabold">{data.properties.length}</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4">
            <div className="text-xs text-teal-200">Tiffin Kitchens</div>
            <div className="text-2xl font-extrabold">{data.tiffins.length}</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4">
            <div className="text-xs text-teal-200">Saboot Vault Locks</div>
            <div className="text-2xl font-extrabold">{data.proofs.length}</div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-300 text-teal-950 text-xs font-bold px-4 py-3 rounded-2xl">
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-300 text-red-900 text-xs font-bold px-4 py-3 rounded-2xl">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-sm font-semibold text-slate-600">
          Loading platform records...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-extrabold text-slate-900">
              Listed Rooms ({data.properties.length})
            </h2>
            {data.properties.length === 0 ? (
              <p className="text-xs text-slate-500">No rooms available or restricted by admin auth.</p>
            ) : (
              data.properties.map((p) => {
                const id = String(p._id ?? "");
                const title = String(p.title ?? "Untitled Room");
                const city = String(p.city ?? "");
                const rent = Number(p.rent ?? 0);
                const ownerName = String(p.ownerName ?? "Owner");

                return (
                  <div
                    key={id || title}
                    className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{title}</div>
                      <div className="text-slate-600">
                        {city} • ₹{rent.toLocaleString("en-IN")}/mo • Owner: {ownerName}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!id || busyId === id}
                      onClick={() => void handleDelete("property", id, title)}
                      className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      {busyId === id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                );
              })
            )}
          </section>

          <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-extrabold text-slate-900">
              Listed Tiffin Services ({data.tiffins.length})
            </h2>
            {data.tiffins.length === 0 ? (
              <p className="text-xs text-slate-500">No tiffin services available or restricted by admin auth.</p>
            ) : (
              data.tiffins.map((tf) => {
                const id = String(tf._id ?? "");
                const kitchen = String(tf.kitchenName || tf.title || "Tiffin Kitchen");
                const city = String(tf.city ?? "");
                const monthly = Number(tf.pricePerMonth ?? tf.monthlyPrice ?? 0);
                const providerName = String(tf.providerName ?? "Provider");

                return (
                  <div
                    key={id || kitchen}
                    className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{kitchen}</div>
                      <div className="text-slate-600">
                        {city} • ₹{monthly.toLocaleString("en-IN")}/mo • {providerName}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!id || busyId === id}
                      onClick={() => void handleDelete("tiffin", id, kitchen)}
                      className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      {busyId === id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}
    </main>
  );
}