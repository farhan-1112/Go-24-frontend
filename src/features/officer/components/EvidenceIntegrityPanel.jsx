import React, { useState } from "react";
import { ShieldCheck, ShieldAlert, RefreshCw, AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";
import { officerApi } from "../../../api/officerApi";
import { formatIstDateTime } from "../../../utils/dateTime";

const STATUS_BADGE = {
  VERIFIED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  PASS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WARNING: "bg-amber-50 text-amber-800 border-amber-200",
  SUSPICIOUS: "bg-orange-50 text-orange-800 border-orange-300",
  FAILED: "bg-rose-50 text-rose-800 border-rose-300",
  "NOT AVAILABLE": "bg-slate-100 text-slate-600 border-slate-200",
  "NOT CHECKED": "bg-slate-100 text-slate-500 border-slate-200",
};

const CLASS_STYLE = {
  "Strong evidence": "text-emerald-700",
  "Acceptable evidence": "text-blue-700",
  "Needs manual verification": "text-amber-700",
  "High evidence risk": "text-rose-700",
};

export function EvidenceIntegrityPanel({ trackingId, initialReport = null, initialReview = null }) {
  const [report, setReport] = useState(initialReport);
  const [review, setReview] = useState(initialReview);
  const [verifying, setVerifying] = useState(false);
  const [verifyErr, setVerifyErr] = useState(null);

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [decision, setDecision] = useState(initialReview?.decision || "verified_acceptable");
  const [note, setNote] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState(null);

  const handleRunVerification = async () => {
    setVerifying(true);
    setVerifyErr(null);
    try {
      const res = await officerApi.verifyEvidenceIntegrity(trackingId);
      setReport(res.integrity_report);
      if (res.manual_review) setReview(res.manual_review);
    } catch (err) {
      setVerifyErr(
        err?.response?.data?.error?.message || err?.message || "Verification failed."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (note.trim().length < 3) {
      setVerifyErr("Please enter at least 3 characters in the verification note before saving.");
      return;
    }
    setSavingReview(true);
    setReviewMsg(null);
    setVerifyErr(null);
    try {
      const res = await officerApi.submitEvidenceReview(trackingId, {
        decision,
        note: note.trim(),
      });
      setReview(res.manual_review);
      setNote("");
      setShowReviewForm(false);
      setReviewMsg("Manual evidence review saved and audited.");
    } catch (err) {
      setVerifyErr(
        err?.response?.data?.error?.message || err?.message || "Failed to save review."
      );
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div className="pt-3 border-t border-slate-200/70 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-display font-bold text-landing-navy flex items-center gap-1.5">
          <ClipboardCheck className="w-3.5 h-3.5 text-blue-600" />
          <span>6-Component Evidence Integrity Check</span>
        </div>
        <button
          type="button"
          onClick={handleRunVerification}
          disabled={verifying}
          className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-display font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${verifying ? "animate-spin" : ""}`} />
          <span>{verifying ? "Verifying..." : "Verify SHA-256 & Re-run"}</span>
        </button>
      </div>

      {verifyErr && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800">
          {verifyErr}
        </div>
      )}
      {reviewMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>{reviewMsg}</span>
        </div>
      )}

      {report ? (
        <div className="space-y-2.5">
          {report.critical_integrity_warning && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-[11px] text-rose-900 font-semibold flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                CRITICAL SHA-256 MISMATCH: Stored original file bytes differ from upload hash. Do not rely on this evidence until investigated.
              </span>
            </div>
          )}

          {/* Overview Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">Integrity Score</div>
              <div className={`font-display font-bold text-sm ${CLASS_STYLE[report.integrity_classification] || "text-landing-navy"}`}>
                {report.integrity_score != null ? `${Math.round(report.integrity_score)}/100` : "N/A"}
              </div>
              <div className="text-[10px] text-slate-600 truncate">
                {report.integrity_classification}
              </div>
            </div>
            <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">Evaluated</div>
              <div className="font-display font-bold text-sm text-landing-navy">
                {report.evaluated_count}/{report.total_components}
              </div>
              <div className="text-[10px] text-slate-500">checks scored</div>
            </div>
            <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">Warnings</div>
              <div className={`font-display font-bold text-sm ${report.warning_count > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                {report.warning_count}
              </div>
              <div className="text-[10px] text-slate-500">flagged checks</div>
            </div>
            <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">Unavailable</div>
              <div className="font-display font-bold text-sm text-slate-700">
                {report.unavailable_count}
              </div>
              <div className="text-[10px] text-slate-500">not penalized</div>
            </div>
          </div>

          {/* 6 Component Breakdown Rows */}
          <div className="space-y-1.5">
            {(report.breakdown || []).map((row) => (
              <div
                key={row.key}
                className="rounded-xl bg-white/85 border border-slate-200/75 px-3 py-2 text-[11px] space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-landing-navy flex items-center gap-1.5">
                    {row.status === "VERIFIED" || row.status === "PASS" ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    )}
                    <span>{row.label}</span>
                    <span className="text-[10px] font-mono text-slate-400">({row.weight}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {row.score != null && (
                      <span className="font-mono text-[10px] text-slate-600">
                        {Math.round(row.score)}/100
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                        STATUS_BADGE[row.status] || STATUS_BADGE["NOT CHECKED"]
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>
                </div>
                {row.explanation && (
                  <p className="text-[10px] text-slate-500 leading-snug">{row.explanation}</p>
                )}
              </div>
            ))}
          </div>

          <p className="text-[10px] text-slate-500 italic">{report.disclaimer}</p>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          Click <strong>Verify SHA-256 &amp; Re-run</strong> to execute the live 6-component verification suite on the stored original photo.
        </p>
      )}

      {/* Existing Manual Review Record */}
      {review && (
        <div className="rounded-xl bg-blue-50/80 border border-blue-200 px-3 py-2 text-[11px] text-blue-900 space-y-0.5">
          <div className="font-bold">
            Manual Review: {String(review.decision || "").replace(/_/g, " ")}
          </div>
          <div className="text-blue-800">{review.note}</div>
          <div className="text-[10px] text-blue-700">
            By {review.officer_name || "Officer"} · {formatIstDateTime(review.reviewed_at)}
          </div>
        </div>
      )}

      {/* Officer Manual Review Action */}
      <div>
        <button
          type="button"
          onClick={() => setShowReviewForm((v) => !v)}
          className="text-[11px] font-display font-semibold text-blue-700 hover:underline"
        >
          {showReviewForm ? "Cancel Manual Review" : "Record Manual Evidence Review"}
        </button>

        {showReviewForm && (
          <form onSubmit={handleSaveReview} className="mt-2 rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs">
            <select
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 text-xs"
            >
              <option value="verified_acceptable">Mark Evidence Acceptable</option>
              <option value="needs_additional_evidence">Request Additional Evidence</option>
              <option value="flagged_suspicious">Flag Suspicious for Escalation</option>
            </select>
            <textarea
              rows={2}
              required
              minLength={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (verifyErr) setVerifyErr(null);
              }}
              placeholder="Internal verification note (minimum 3 characters, mandatory)..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
            />
            {note.length > 0 && note.trim().length < 3 && (
              <p className="text-[10px] text-amber-700 font-medium">
                Please enter at least 3 characters ({note.trim().length}/3).
              </p>
            )}
            <button
              type="submit"
              disabled={savingReview}
              className="w-full h-8 rounded-lg bg-[#0F2A5C] hover:bg-[#0A2049] text-white font-display font-semibold text-xs disabled:opacity-50 cursor-pointer"
            >
              {savingReview ? "Saving..." : "Save Audited Manual Review"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
