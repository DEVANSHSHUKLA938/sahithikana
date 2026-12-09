"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Upload,
  FileText,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Clock,
  Sparkles,
} from "lucide-react";

interface RedFlag {
  title: string;
  severity: string;
  explanation: string;
}

interface RentDetails {
  monthlyRent?: string;
  securityDeposit?: string;
  lockInPeriod?: string;
  noticePeriod?: string;
  rentIncrement?: string;
}

interface AgreementReport {
  _id: string;
  fileName: string;
  fileUrl: string;
  safetyScore: number;
  summary: string;
  rentDetails: RentDetails;
  redFlags: RedFlag[];
  goodClauses: string[];
  createdAt: string;
}

function OriginalAgreementAnalyzer() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [currentReport, setCurrentReport] = useState<AgreementReport | null>(null);
  const [history, setHistory] = useState<AgreementReport[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      const res = await fetch("/api/analyze");
      const data = await res.json();
      if (data.success && Array.isArray(data.agreements)) {
        setHistory(data.agreements);
      }
    } catch {
      // Ignore silent history fetch errors on initial load
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError("");
    }
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a rent agreement PDF or image first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to analyze the rent agreement.");
      }

      setCurrentReport(data.agreement);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      fetchHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while analyzing the document."
      );
    } finally {
      setLoading(false);
    }
  }

  function getScoreColor(score: number) {
    if (score >= 75) return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (score >= 50) return "text-amber-700 bg-amber-50 border-amber-200";
    return "text-rose-700 bg-rose-50 border-rose-200";
  }

  function getSeverityBadge(severity: string) {
    const level = severity.toLowerCase();
    if (level === "high") return "bg-rose-100 text-rose-800 border-rose-200";
    if (level === "medium") return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-slate-100 text-slate-800 border-slate-200";
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-teal-700 text-white p-2 rounded-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                SahiThikana
              </h1>
              <p className="text-xs text-slate-500">
                Rent Agreement Verification & Trap Detector / किराया अनुबंध जांच
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Sparkles className="w-3.5 h-3.5" />
            SahiThikana Legal Shield
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Upload Card */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-1">
            Upload Your Rent Agreement
          </h2>
          <p className="text-sm text-slate-500 mb-5">
            Upload a PDF or clear photo (JPG/PNG) of your rental contract to detect hidden clauses, unfair deposit rules, and key financial terms.
          </p>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-8 text-center cursor-pointer transition bg-slate-50/60 hover:bg-indigo-50/30"
            >
              <Upload className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
              {selectedFile ? (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB — Click to change file
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-800">
                    Click to select a rent agreement file
                  </p>
                  <p className="text-xs text-slate-500">
                    Supports PDF, PNG, JPG, and WEBP documents
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !selectedFile}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium text-sm transition shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Agreement...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Rent Agreement
                </>
              )}
            </button>
          </form>
        </section>

        {/* Analysis Report */}
        {currentReport && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>{currentReport.fileName}</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Agreement Analysis Report
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`px-4 py-2 rounded-xl border font-bold text-sm ${getScoreColor(
                    currentReport.safetyScore
                  )}`}
                >
                  Safety Score: {currentReport.safetyScore}/100
                </div>
                <a
                  href={currentReport.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
                >
                  View Document
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Summary */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Executive Summary
              </h3>
              <p className="text-sm text-slate-800 leading-relaxed">
                {currentReport.summary}
              </p>
            </div>

            {/* Key Rent Details */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Key Financial &amp; Contract Terms
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Monthly Rent</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {currentReport.rentDetails?.monthlyRent || "Not mentioned"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Security Deposit</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {currentReport.rentDetails?.securityDeposit || "Not mentioned"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Lock-in Period</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {currentReport.rentDetails?.lockInPeriod || "Not mentioned"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Notice Period</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {currentReport.rentDetails?.noticePeriod || "Not mentioned"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs text-slate-500">Annual Rent Increment</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {currentReport.rentDetails?.rentIncrement || "Not mentioned"}
                  </p>
                </div>
              </div>
            </div>

            {/* Red Flags */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Potential Risks &amp; Red Flags ({currentReport.redFlags?.length || 0})
              </h3>
              {currentReport.redFlags && currentReport.redFlags.length > 0 ? (
                <div className="space-y-3">
                  {currentReport.redFlags.map((flag, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-rose-200/80 bg-rose-50/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {flag.title}
                        </h4>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${getSeverityBadge(
                            flag.severity
                          )}`}
                        >
                          {flag.severity} Risk
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {flag.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No major red flags detected in this document.
                </p>
              )}
            </div>

            {/* Good Clauses */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Tenant-Friendly &amp; Fair Clauses
              </h3>
              {currentReport.goodClauses && currentReport.goodClauses.length > 0 ? (
                <ul className="space-y-2">
                  {currentReport.goodClauses.map((clause, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-slate-700 flex items-start gap-2.5 bg-emerald-50/50 border border-emerald-100 p-3 rounded-xl"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{clause}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No specific tenant-friendly clauses highlighted.
                </p>
              )}
            </div>
          </section>
        )}

        {/* Recent History */}
        {history.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              Recent Analyses
            </h2>
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div
                  key={item._id}
                  onClick={() => setCurrentReport(item)}
                  className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 px-3 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.fileName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.summary}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold px-3 py-1 rounded-full border ${getScoreColor(
                      item.safetyScore
                    )}`}
                  >
                    {item.safetyScore}/100
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function CheckAgreementPage() {
  return (
    <div>
      <div className="max-w-4xl mx-auto px-4 pt-5">
        <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border-2 border-teal-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <div className="text-sm font-bold text-teal-950">
              Share Contract Report with Parents / माता-पिता के साथ अनुबंध रिपोर्ट साझा करें
            </div>
            <div className="text-xs text-teal-800 mt-0.5">
              Upload your PDF or image below to detect hidden deposit deductions, then send the summary on WhatsApp.
            </div>
          </div>
          <a
            href="https://wa.me/?text=SahiThikana%20AI%20Rent%20Agreement%20Report%20-%20Verified%20via%20SahiThikana."
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs"
          >
            Share on Parent WhatsApp / व्हाट्सएप पर भेजें
          </a>
        </div>
      </div>
      <OriginalAgreementAnalyzer />
    </div>
  );
}
