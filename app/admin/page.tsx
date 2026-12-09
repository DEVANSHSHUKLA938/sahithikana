"use client";
import { useEffect, useState } from "react";

export default function AdminControlPage() {
  const [data, setData] = useState<{
    properties: Record<string, unknown>[];
    tiffins: Record<string, unknown>[];
    proofs: Record<string, unknown>[];
  }>({ properties: [], tiffins: [], proofs: [] });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin");
      const json = await res.json();
      setData({
        properties: json.properties || [],
        tiffins: json.tiffins || [],
        proofs: json.proofs || [],
      });
    } catch {
      setNotice("Could not load platform records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleDelete(type: "property" | "tiffin", id: string, label: string) {
    if (!window.confirm(`Delete ${type}: "${label}" permanently?`)) return;
    setNotice("");
    setBusyId(id);
    try {
      const res = await fetch("/api/admin?type=" + type + "&id=" + encodeURIComponent(id), {
        method: "DELETE",
        headers: { "x-user-role": "admin" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setNotice(err.error || "Could not remove item.");
        return;
      }
      setNotice("Removed successfully.");
      await refresh();
    } catch {
      setNotice("Network error while removing item.");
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
            <div className="text-xs text-teal-200">Verified Rooms</div>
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

      {loading ? (
        <div className="text-center py-8 text-sm font-semibold text-slate-600">Loading platform records...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-extrabold text-slate-900">Listed Rooms ({data.properties.length})</h2>
            {data.properties.map((p) => {
              const id = String(p._id);
              const title = String(p.title);
              return (
                <div key={id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{title}</div>
                    <div className="text-slate-600">{String(p.city)} • ₹{String(p.rent)}/mo • Owner: {String(p.ownerName)}</div>
                  </div>
                  <button
                    disabled={busyId === id}
                    onClick={() => handleDelete("property", id, title)}
                    className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    {busyId === id ? "Removing..." : "Remove"}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-extrabold text-slate-900">Listed Tiffin Services ({data.tiffins.length})</h2>
            {data.tiffins.map((tf) => {
              const id = String(tf._id);
              const kitchen = String(tf.kitchenName);
              return (
                <div key={id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{kitchen}</div>
                    <div className="text-slate-600">{String(tf.city)} • ₹{String(tf.monthlyPrice)}/mo • {String(tf.providerName)}</div>
                  </div>
                  <button
                    disabled={busyId === id}
                    onClick={() => handleDelete("tiffin", id, kitchen)}
                    className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    {busyId === id ? "Removing..." : "Remove"}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}
    </main>
  );
}
