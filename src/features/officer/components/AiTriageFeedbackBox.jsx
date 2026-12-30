import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BarChart3, Check, AlertTriangle, X } from "lucide-react";
import { officerApi } from "../../../api/officerApi";

const FEEDBACK_CATEGORIES = [
  { value: "pothole", label: "Road / pothole" },
  { value: "road_crack", label: "Road crack" },
  { value: "broken_road", label: "Broken road" },
  { value: "garbage", label: "Garbage / solid waste" },
  { value: "water_leakage", label: "Water leakage" },
  { value: "other_civic", label: "Other civic issue" },
  { value: "not_valid_civic", label: "Not a valid civic issue" },
];

const FEEDBACK_SEVERITIES = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "severe", label: "Severe" },
  { value: "cannot_determine", label: "Cannot determine" },
];

function formatModelDisplayName(rawVersion, isSimulated) {
  if (!rawVersion) return "Go-24 Vision Model";
  if (isSimulated || rawVersion === "fake-vision-v1") return rawVersion;
  const verMatch = String(rawVersion).match(/^(v\d+\.\d+\.\d+)/i);
  if (verMatch) {
    return `Go-24 Vision Model (${verMatch[1]})`;
  }
  return rawVersion;
}

/**
 * Renders AI vision triage predictions, top-2 scores, optional scene text,
 * and the "Was the AI right?" officer feedback control.
 */
export function AiTriageFeedbackBox({
  trackingId,
  ai,
  initialFeedback,
  CategoryIcon,
  onFeedbackSaved,
}) {
  const { t } = useTranslation();

  const [choice, setChoice] = useState(
    initialFeedback
      ? initialFeedback.feedback_type || (initialFeedback.is_correct ? "correct" : "incorrect")
      : null
  );
  const [correctedCategory, setCorrectedCategory] = useState(
    initialFeedback?.corrected_category || ""
  );
  const [correctedSeverity, setCorrectedSeverity] = useState(
    initialFeedback?.corrected_severity || ""
  );
  const [officerNotes, setOfficerNotes] = useState(
    initialFeedback?.officer_notes || ""
  );
  const [verificationStatus, setVerificationStatus] = useState(
    initialFeedback?.verification_status || null
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    setChoice(
      initialFeedback
        ? initialFeedback.feedback_type || (initialFeedback.is_correct ? "correct" : "incorrect")
        : null
    );
    setCorrectedCategory(initialFeedback?.corrected_category || "");
    setCorrectedSeverity(initialFeedback?.corrected_severity || "");
    setOfficerNotes(initialFeedback?.officer_notes || "");
    setVerificationStatus(initialFeedback?.verification_status || null);
  }, [initialFeedback, trackingId]);

  if (!ai || ai.status !== "completed") {
    return null;
  }

  const topPredictions =
    Array.isArray(ai.top_predictions) && ai.top_predictions.length > 0
      ? ai.top_predictions.slice(0, 2)
      : [
          {
            category: ai.category || "other",
            confidence: ai.category_confidence ?? 0,
          },
        ];

  // Keep Detected Class percentage consistent with coarse Top Model Predictions on legacy records
  const matchingTopPred = topPredictions.find(
    (p) => String(p?.category || "").toLowerCase() === String(ai.category || "").toLowerCase()
  );
  const displayedConfidence =
    matchingTopPred && Number.isFinite(Number(matchingTopPred.confidence))
      ? Number(matchingTopPred.confidence)
      : Number(ai.category_confidence || 0);

  const isSimulated = Boolean(ai.is_simulated || ai.model_version === "fake-vision-v1");
  const isPilot = Boolean(ai.is_pilot && !isSimulated);
  const hasEstimatedSeverity = Boolean(ai.severity && ai.severity !== "pending");
  const severityDisplay = hasEstimatedSeverity
    ? ai.severity
    : t("officer.detail.severity_not_estimated", "Severity not estimated — please set");

  const saveFeedback = async (feedbackType, categoryOverride, severityOverride, notesOverride) => {
    const isCorrect = feedbackType === "correct";
    if (!isCorrect && !categoryOverride) {
      setErrorMsg(t("officer.detail.ai_feedback_select_category", "Please select the correct category."));
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = {
        is_correct: isCorrect,
        feedback_type: feedbackType,
        corrected_category: isCorrect ? undefined : categoryOverride,
        corrected_severity: severityOverride || undefined,
        officer_notes: (notesOverride || "").trim() || undefined,
      };
      const saved = await officerApi.submitAiFeedback(trackingId, payload);
      setChoice(saved.feedback_type || (saved.is_correct ? "correct" : "incorrect"));
      setCorrectedCategory(saved.corrected_category || "");
      setCorrectedSeverity(saved.corrected_severity || "");
      setVerificationStatus(saved.verification_status || "pending");
      setStatusMsg(
        `Feedback saved (${saved.corrected_category}${saved.corrected_severity ? ` · ${saved.corrected_severity}` : ""})${
          saved.verification_status === "conflicting"
            ? " — flagged for reviewer conflict resolution."
            : " — queued for verification."
        }`
      );
      if (onFeedbackSaved) {
        onFeedbackSaved(saved);
      }
    } catch (err) {
      setErrorMsg(
        err?.message || t("officer.detail.ai_feedback_error", "Failed to save AI feedback.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSelectYes = () => {
    setChoice("correct");
    setErrorMsg(null);
    void saveFeedback("correct", undefined, correctedSeverity, officerNotes);
  };

  const handleSelectPartial = () => {
    setChoice("partially_correct");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleSelectNo = () => {
    setChoice("incorrect");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleSubmitCorrection = (e) => {
    e.preventDefault();
    void saveFeedback(choice || "incorrect", correctedCategory, correctedSeverity, officerNotes);
  };

  return (
    <div className="space-y-3 text-xs">
      {isSimulated && (
        <div
          role="note"
          className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2 text-amber-900 font-semibold"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            {t(
              "officer.detail.simulated_banner",
              "SIMULATED (test mode) — synthetic development output; do not rely on this for field triage."
            )}
          </span>
        </div>
      )}

      {isPilot && (
        <div
          role="note"
          className="p-2.5 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-800 font-medium"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            {t(
              "officer.detail.pilot_banner",
              "Experimental (pilot) — non-binding model preview; verify photo before dispatch."
            )}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-2xl flex items-center gap-2.5">
          {CategoryIcon && (
            <div className="w-8 h-8 rounded-lg bg-purple-100/80 text-purple-700 flex items-center justify-center shrink-0">
              <CategoryIcon className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <span className="text-[10px] text-slate-500 font-medium block">
              {t("officer.detail.detected_class", "Detected Class")}
            </span>
            <span className="text-sm font-display font-bold text-landing-navy capitalize block truncate">
              {ai.category}{" "}
              {!isSimulated && (
                <span className="text-[11px] text-purple-700 font-mono">
                  ({Math.round(displayedConfidence * 100)}%)
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="p-3 bg-amber-50/60 border border-amber-100 rounded-2xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-500 font-medium block">
              {t("officer.detail.estimated_severity", "Estimated Severity")}
            </span>
            <span
              className={`text-sm font-display font-bold mt-0.5 block ${
                hasEstimatedSeverity ? "text-landing-navy capitalize" : "text-amber-800"
              }`}
            >
              {severityDisplay}
            </span>
          </div>
        </div>
      </div>

      {!isSimulated && topPredictions.length > 0 && (
        <div className="p-2.5 bg-slate-50/90 border border-slate-200/80 rounded-xl">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide block mb-1.5">
            {t("officer.detail.top_predictions", "Top Model Predictions")}
          </span>
          <div className="flex flex-wrap gap-2">
            {topPredictions.map((pred, idx) => (
              <span
                key={`${pred.category}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold capitalize"
              >
                <span>{pred.category}</span>
                <span className="text-slate-500 font-normal">
                  {Math.round((pred.confidence || 0) * 100)}%
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {Boolean(ai.scene_description) && (
        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide block mb-1">
            {t("officer.detail.scene_analysis", "Scene Analysis")}
          </span>
          <p className="text-slate-700 leading-relaxed">{ai.scene_description}</p>
        </div>
      )}

      {ai.likely_ai_generated === true && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Suspected synthetic / AI-generated media flagged in triage.</span>
        </div>
      )}

      <div className="pt-2 border-t border-slate-200/70 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-700">
            {t("officer.detail.ai_feedback_title", "Review AI Prediction")}
          </span>
          <div className="inline-flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              disabled={saving}
              onClick={handleSelectYes}
              aria-pressed={choice === "correct"}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                choice === "correct"
                  ? "bg-emerald-600 text-white border-emerald-700"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-emerald-50"
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t("officer.detail.ai_feedback_yes", "Correct")}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSelectPartial}
              aria-pressed={choice === "partially_correct"}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                choice === "partially_correct"
                  ? "bg-amber-600 text-white border-amber-700"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50"
              }`}
            >
              <span>Partially Correct</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSelectNo}
              aria-pressed={choice === "incorrect"}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                choice === "incorrect"
                  ? "bg-rose-600 text-white border-rose-700"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-rose-50"
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>{t("officer.detail.ai_feedback_no", "Incorrect")}</span>
            </button>
          </div>
        </div>

        {(choice === "incorrect" || choice === "partially_correct") && (
          <form onSubmit={handleSubmitCorrection} className="space-y-2 pt-1.5 bg-slate-50/90 border border-slate-200 rounded-xl p-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor="ai-corrected-category" className="block text-[10px] font-semibold text-slate-600 mb-1">
                  {t("officer.detail.ai_feedback_corrected_label", "Correct Issue Category")}
                </label>
                <select
                  id="ai-corrected-category"
                  value={correctedCategory}
                  onChange={(e) => setCorrectedCategory(e.target.value)}
                  disabled={saving}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select correct category...</option>
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ai-corrected-severity" className="block text-[10px] font-semibold text-slate-600 mb-1">
                  Correct Severity (independent)
                </label>
                <select
                  id="ai-corrected-severity"
                  value={correctedSeverity}
                  onChange={(e) => setCorrectedSeverity(e.target.value)}
                  disabled={saving}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Leave unspecified</option>
                  {FEEDBACK_SEVERITIES.map((sev) => (
                    <option key={sev.value} value={sev.value}>
                      {sev.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ai-officer-notes" className="block text-[10px] font-semibold text-slate-600 mb-1">
                Optional Explanation
              </label>
              <input
                id="ai-officer-notes"
                type="text"
                maxLength={500}
                value={officerNotes}
                onChange={(e) => setOfficerNotes(e.target.value)}
                disabled={saving}
                placeholder="e.g., Garbage accumulated on asphalt road, small pile"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              {verificationStatus && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-700 capitalize">
                  Status: {verificationStatus}
                </span>
              )}
              <button
                type="submit"
                disabled={saving || !correctedCategory}
                className="ml-auto px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                {saving
                  ? t("officer.detail.ai_feedback_saving", "Saving...")
                  : t("officer.detail.ai_feedback_submit", "Save Verified Feedback")}
              </button>
            </div>
          </form>
        )}

        {statusMsg && <p className="text-[11px] font-medium text-emerald-700">{statusMsg}</p>}
        {errorMsg && <p className="text-[11px] font-medium text-rose-700">{errorMsg}</p>}
      </div>

      <div className="text-[10px] text-slate-500 border-t border-slate-200/70 pt-2 italic">
        {t("officer.detail.advisory_note", {
          version: formatModelDisplayName(ai.model_version, isSimulated),
          defaultValue: `Model: ${formatModelDisplayName(ai.model_version, isSimulated)} • Non-binding advisory signal; field officer assessment is authoritative.`,
        })}
      </div>
    </div>
  );
}
