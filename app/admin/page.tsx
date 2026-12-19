"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface AdminUserItem {
  _id: string;
  name: string;
  phone: string;
  role: string;
  verificationStatus: VerificationStatus;
  isVerified: boolean;
  nonBrokerDeclared: boolean;
  verificationProof: string;
  businessOrKitchenName: string;
  serviceArea: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface AdminOverviewData {
  properties: Record<string, unknown>[];
  tiffins: Record<string, unknown>[];
  proofs: Record<string, unknown>[];
  users: AdminUserItem[];
}

const ADMIN_KEY_STORAGE = "sahithikana_admin_key";

const STATUS_PRIORITY: Record<VerificationStatus, number> = {
  pending_verification: 0,
  verified: 1,
  rejected_broker: 2,
};

export default function AdminControlPage() {
  const [data, setData] = useState<AdminOverviewData>({
    properties: [],
    tiffins: [],
    proofs: [],
    users: [],
  });
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminKeyInput, setAdminKeyInput] = useState("");
  const [activeAdminKey, setActiveAdminKey] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const refresh = useCallback(async (overrideKey?: string) => {
    setLoading(true);
    setErrorMsg("");

    const keyToUse =
      typeof overrideKey === "string"
        ? overrideKey.trim()
        : (typeof window !== "undefined"
            ? window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
            : ""
          ).trim();

    try {
      const headers: Record<string, string> = {};
      if (keyToUse) {
        headers["x-admin-key"] = keyToUse;
      }

      const res = await fetch("/api/admin", {
        cache: "no-store",
        credentials: "include",
        headers,
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        properties?: Record<string, unknown>[];
        tiffins?: Record<string, unknown>[];
        proofs?: Record<string, unknown>[];
        users?: AdminUserItem[];
      };

      if (!res.ok) {
        setAuthorized(false);
        setActiveAdminKey("");
        if (typeof window !== "undefined" && keyToUse) {
          window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
        }
        setErrorMsg(
          json.error ||
            "Admin access required. Enter your ADMIN_API_KEY to unlock."
        );
        setData({ properties: [], tiffins: [], proofs: [], users: [] });
        return;
      }

      if (typeof window !== "undefined" && keyToUse) {
        window.sessionStorage.setItem(ADMIN_KEY_STORAGE, keyToUse);
      }
      setActiveAdminKey(keyToUse);
      setAuthorized(true);
      setData({
        properties: Array.isArray(json.properties) ? json.properties : [],
        tiffins: Array.isArray(json.tiffins) ? json.tiffins : [],
        proofs: Array.isArray(json.proofs) ? json.proofs : [],
        users: Array.isArray(json.users) ? json.users : [],
      });
    } catch (err) {
      console.error("[AdminControlPage] Failed to load overview:", err);
      setAuthorized(false);
      setErrorMsg("Could not load platform records.");
      setData({ properties: [], tiffins: [], proofs: [], users: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const handleRoleChange = () => {
      void refresh();
    };

    window.addEventListener("sahithikana-role-change", handleRoleChange);
    return () => {
      window.removeEventListener("sahithikana-role-change", handleRoleChange);
    };
  }, [refresh]);

  const sortedUsers = useMemo(() => {
    return [...data.users].sort((a, b) => {
      const rankA = STATUS_PRIORITY[a.verificationStatus] ?? 3;
      const rankB = STATUS_PRIORITY[b.verificationStatus] ?? 3;
      return rankA - rankB;
    });
  }, [data.users]);

  const pendingUsersCount = useMemo(
    () =>
      data.users.filter((u) => u.verificationStatus === "pending_verification")
        .length,
    [data.users]
  );

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = adminKeyInput.trim();
    if (!trimmed) {
      setErrorMsg("Please enter your ADMIN_API_KEY.");
      return;
    }
    setNotice("");
    await refresh(trimmed);
  }

  function handleLockAdmin() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    }
    setAdminKeyInput("");
    setActiveAdminKey("");
    setAuthorized(false);
    setNotice("");
    setErrorMsg("Admin session locked.");
    setData({ properties: [], tiffins: [], proofs: [], users: [] });
  }

  async function handleVerificationUpdate(
    user: AdminUserItem,
    nextStatus: VerificationStatus
  ) {
    if (!user._id) return;

    if (
      nextStatus === "rejected_broker" &&
      !window.confirm(
        `Flag "${user.name}" (${user.phone}) as Rejected Broker? They will be blocked from publishing.`
      )
    ) {
      return;
    }

    setNotice("");
    setErrorMsg("");
    setBusyId(user._id);

    try {
      const key =
        activeAdminKey ||
        (typeof window !== "undefined"
          ? window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
          : ""
        ).trim();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (key) {
        headers["x-admin-key"] = key;
      }

      const res = await fetch("/api/admin", {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({
          userId: user._id,
          verificationStatus: nextStatus,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setErrorMsg(
          payload.error || `Could not update account status (${res.status}).`
        );
        return;
      }

      const actionLabel =
        nextStatus === "verified"
          ? "verified"
          : nextStatus === "rejected_broker"
          ? "flagged as rejected broker"
          : "moved back to pending";

      setNotice(`${user.name} (${user.role.toUpperCase()}) ${actionLabel}.`);
      await refresh(key);
    } catch (err) {
      console.error("[AdminControlPage] Verification update failed:", err);
      setErrorMsg("Network error while updating verification status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSpotlight(
    id: string,
    title: string,
    nextBoosted: boolean
  ) {
    if (!id) return;
    setBusyId(id);
    setErrorMsg("");
    setNotice("");
    try {
      const key = (
        typeof window !== "undefined"
          ? window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
          : ""
      ).trim();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (key) {
        headers["x-admin-key"] = key;
      }

      const res = await fetch("/api/admin", {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({
          propertyId: id,
          isBoosted: nextBoosted,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(
          payload.error || `Could not update spotlight (${res.status}).`
        );
        return;
      }

      setNotice(
        `${title} spotlight ${nextBoosted ? "enabled" : "disabled"}.`
      );
      await refresh(key);
    } catch (err) {
      console.error("[AdminControlPage] Spotlight update failed:", err);
      setErrorMsg("Network error while updating spotlight.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleTogglePropertyVerified(
    id: string,
    title: string,
    nextVerified: boolean
  ) {
    if (!id) return;
    setBusyId(id);
    setErrorMsg("");
    setNotice("");
    try {
      const key = (
        activeAdminKey ||
        (typeof window !== "undefined"
          ? window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
          : "")
      ).trim();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (key) {
        headers["x-admin-key"] = key;
      }

      const res = await fetch("/api/admin", {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({
          propertyId: id,
          isVerified: nextVerified,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(
          payload.error || `Could not update room verification (${res.status}).`
        );
        return;
      }

      setNotice(
        `${title} marked as ${nextVerified ? "Verified" : "Unverified"}.`
      );
      await refresh(key);
    } catch (err) {
      console.error("[AdminControlPage] Property verification update failed:", err);
      setErrorMsg("Network error while updating room verification.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(
    type: "property" | "tiffin",
    id: string,
    label: string
  ) {
    if (!id) return;
    if (!window.confirm(`Delete ${type}: "${label}" permanently?`)) {
      return;
    }

    setNotice("");
    setErrorMsg("");
    setBusyId(id);

    try {
      const key =
        activeAdminKey ||
        (typeof window !== "undefined"
          ? window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
          : ""
        ).trim();

      const headers: Record<string, string> = {};
      if (key) {
        headers["x-admin-key"] = key;
      }

      const res = await fetch(
        `/api/admin?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
          headers,
        }
      );

      const payload = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setErrorMsg(payload.error || `Could not remove item (${res.status}).`);
        return;
      }

      setNotice("Removed successfully.");
      await refresh(key);
    } catch (err) {
      console.error("[AdminControlPage] Delete failed:", err);
      setErrorMsg("Network error while removing item.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {loading ? (
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 text-center text-sm font-semibold text-slate-600">
          Verifying admin access and loading platform records...
        </div>
      ) : !authorized ? (
        <section className="bg-white border-2 border-orange-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-orange-100 text-orange-800 px-3 py-1 rounded-full">
            Restricted Area
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Admin Access Required
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {errorMsg ||
              "This control center is only available to authorized administrators. Enter your ADMIN_API_KEY below to unlock."}
          </p>

          <form
            onSubmit={handleUnlockSubmit}
            className="flex flex-col sm:flex-row gap-3 max-w-lg pt-1"
          >
            <input
              type="password"
              value={adminKeyInput}
              onChange={(e) => setAdminKeyInput(e.target.value)}
              placeholder="Enter ADMIN_API_KEY"
              autoComplete="off"
              className="flex-1 rounded-xl border border-slate-300 focus:border-teal-800 focus:outline-none px-4 py-2.5 text-sm text-slate-900"
            />
            <button
              type="submit"
              className="rounded-xl bg-teal-900 hover:bg-teal-800 text-white text-xs font-extrabold px-5 py-2.5 cursor-pointer"
            >
              Unlock Admin
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <Link
              href="/"
              className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2.5"
            >
              Go to Home
            </Link>
            <Link
              href="/owner/list"
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold px-4 py-2.5"
            >
              List Property (Owner)
            </Link>
            <button
              type="button"
              onClick={() => void refresh()}
              className="rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-900 text-xs font-bold px-4 py-2.5 cursor-pointer"
            >
              Recheck Access
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white rounded-3xl p-6 sm:p-8 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-orange-600 px-3 py-1 rounded-full">
                Founder &amp; Admin Control Center
              </span>
              <button
                type="button"
                onClick={handleLockAdmin}
                className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-1.5 cursor-pointer"
              >
                Lock Admin
              </button>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
              SahiThikana Platform Operations
            </h1>
            <p className="text-xs sm:text-sm text-teal-100 mt-1">
              Verify direct owners &amp; tiffin partners, and moderate live-video rooms and Deposit Shield locks.
            </p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              <div className="bg-white/10 rounded-2xl p-4">
                <div className="text-xs text-amber-200">Pending Approvals</div>
                <div className="text-2xl font-extrabold">
                  {pendingUsersCount}
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4">
                <div className="text-xs text-teal-200">Listed Rooms</div>
                <div className="text-2xl font-extrabold">
                  {data.properties.length}
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4">
                <div className="text-xs text-teal-200">Tiffin Kitchens</div>
                <div className="text-2xl font-extrabold">
                  {data.tiffins.length}
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4">
                <div className="text-xs text-teal-200">
                  Deposit Shield Locks
                </div>
                <div className="text-2xl font-extrabold">
                  {data.proofs.length}
                </div>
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

          <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-slate-900">
                  Owner &amp; Tiffin Verification Queue ({sortedUsers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Approve genuine property owners or tiffin kitchens to unlock live publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refresh(activeAdminKey)}
                className="rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1.5 cursor-pointer"
              >
                Refresh Queue
              </button>
            </div>

            {sortedUsers.length === 0 ? (
              <p className="text-xs text-slate-500">
                No owner or tiffin accounts registered yet. Ask the owner to sign in or save their proof once.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedUsers.map((u) => {
                  const isBusy = busyId === u._id;
                  const statusBadgeClass =
                    u.verificationStatus === "verified"
                      ? "bg-emerald-100 text-emerald-800"
                      : u.verificationStatus === "rejected_broker"
                      ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-900";

                  const statusLabel =
                    u.verificationStatus === "verified"
                      ? "VERIFIED"
                      : u.verificationStatus === "rejected_broker"
                      ? "REJECTED BROKER"
                      : "PENDING VERIFICATION";

                  return (
                    <div
                      key={u._id}
                      className="border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {u.name}
                          </span>
                          <span className="uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px]">
                            {u.role}
                          </span>
                          <span
                            className={`uppercase font-extrabold px-2 py-0.5 rounded-full text-[10px] ${statusBadgeClass}`}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <div className="text-slate-600">
                          Phone: <span className="font-semibold text-slate-800">{u.phone || "—"}</span>
                          {u.businessOrKitchenName ? (
                            <>
                              {" "}
                              • {u.businessOrKitchenName}
                            </>
                          ) : null}
                          {u.serviceArea ? <> • {u.serviceArea}</> : null}
                        </div>

                        <div className="text-slate-600">
                          Proof / ID Ref:{" "}
                          <span className="font-semibold text-slate-800">
                            {u.verificationProof || "Not provided"}
                          </span>{" "}
                          • Anti-Broker Pledge:{" "}
                          <span className="font-semibold text-slate-800">
                            {u.nonBrokerDeclared ? "Confirmed" : "No"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {u.verificationStatus !== "verified" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleVerificationUpdate(u, "verified")
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            {isBusy ? "Saving..." : "Approve (Verify)"}
                          </button>
                        )}
                        {u.verificationStatus !== "rejected_broker" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleVerificationUpdate(
                                u,
                                "rejected_broker"
                              )
                            }
                            className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            Reject Broker
                          </button>
                        )}
                        {u.verificationStatus !== "pending_verification" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleVerificationUpdate(
                                u,
                                "pending_verification"
                              )
                            }
                            className="bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            Set Pending
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="font-extrabold text-slate-900">
                Listed Rooms ({data.properties.length})
              </h2>
              {data.properties.length === 0 ? (
                <p className="text-xs text-slate-500">No rooms available.</p>
              ) : (
                data.properties.map((p) => {
                  const id = String(p._id ?? "");
                  const title = String(p.title ?? "Untitled Room");
                  const city = String(p.city ?? "");
                  const rent = Number(p.rent ?? 0);
                  const ownerName = String(p.ownerName ?? "Owner");
                  const isBoosted = Boolean(p.isBoosted);
                  const isVerified = Boolean(p.isVerified);
                  const videoCaptureMode = String(p.videoCaptureMode ?? "");
                  const videoUrl = String(p.videoUrl ?? "");

                  return (
                    <div
                      key={id || title}
                      className="border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                          {id ? (
                            <Link
                              href={`/property/${id}`}
                              className="underline decoration-slate-300 hover:text-teal-800"
                            >
                              {title}
                            </Link>
                          ) : (
                            <span>{title}</span>
                          )}
                          {videoCaptureMode === "live_camera" ? (
                            <span className="inline-block bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-extrabold">
                              Live Geo-Camera
                            </span>
                          ) : videoCaptureMode === "gallery" ? (
                            <span className="inline-block bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full text-[10px] font-extrabold">
                              Gallery Fallback
                            </span>
                          ) : null}
                          <span
                            className={
                              isVerified
                                ? "inline-block bg-teal-100 text-teal-900 px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                                : "inline-block bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                            }
                          >
                            {isVerified ? "Verified" : "Pending Review"}
                          </span>
                          {isBoosted ? (
                            <span className="inline-block bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                              Spotlight
                            </span>
                          ) : null}
                        </div>
                        <div className="text-slate-600">
                          {[String(p.locality ?? "").trim(), city].filter(Boolean).join(", ")} • ₹{rent.toLocaleString("en-IN")}/mo • Owner:{" "}
                          {ownerName}
                          {p.geoLocation && typeof p.geoLocation === "object" ? " • GPS Locked" : ""}
                          {id ? (
                            <>
                              {" "}•{" "}
                              <Link
                                href={`/property/${id}`}
                                className="font-bold text-slate-900 underline hover:text-teal-800"
                              >
                                Inspect Full Details
                              </Link>
                            </>
                          ) : null}
                          {videoUrl ? (
                            <>
                              {" "}•{" "}
                              <a
                                href={videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-teal-800 underline hover:text-teal-950"
                              >
                                Watch Video
                              </a>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!id || busyId === id}
                          onClick={() =>
                            void handleTogglePropertyVerified(id, title, !isVerified)
                          }
                          className={
                            isVerified
                              ? "bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 text-emerald-900 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                              : "bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          }
                        >
                          {isVerified ? "Verified ✓" : "Approve Room"}
                        </button>
                        <button
                          type="button"
                          disabled={!id || busyId === id}
                          onClick={() =>
                            void handleToggleSpotlight(id, title, !isBoosted)
                          }
                          className={
                            isBoosted
                              ? "bg-amber-100 hover:bg-amber-200 disabled:opacity-50 text-amber-900 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                              : "bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                          }
                        >
                          {isBoosted ? "Spotlight: ON" : "Spotlight: OFF"}
                        </button>
                        <button
                          type="button"
                          disabled={!id || busyId === id}
                          onClick={() => void handleDelete("property", id, title)}
                          className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          {busyId === id ? "Removing..." : "Remove"}
                        </button>
                      </div>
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
                <p className="text-xs text-slate-500">
                  No tiffin services available.
                </p>
              ) : (
                data.tiffins.map((tf) => {
                  const id = String(tf._id ?? "");
                  const kitchen = String(
                    tf.kitchenName || tf.title || "Tiffin Kitchen"
                  );
                  const city = String(tf.city ?? "");
                  const monthly = Number(
                    tf.pricePerMonth ?? tf.monthlyPrice ?? 0
                  );
                  const providerName = String(tf.providerName ?? "Provider");

                  return (
                    <div
                      key={id || kitchen}
                      className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {kitchen}
                        </div>
                        <div className="text-slate-600">
                          {city} • ₹{monthly.toLocaleString("en-IN")}/mo •{" "}
                          {providerName}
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
        </>
      )}
    </main>
  );
}