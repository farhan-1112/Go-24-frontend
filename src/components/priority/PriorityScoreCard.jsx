import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Gauge, RefreshCw, ShieldAlert, History, Check, ArrowUp, ArrowDown, MapPin } from "lucide-react";
import { priorityApi } from "../../api/priorityApi";
import { PriorityBadge } from "./PriorityBadge";
import { PriorityBreakdown } from "./PriorityBreakdown";
import { NearbySensitiveLocations } from "./NearbySensitiveLocations";
import { formatIstDateTime } from "../../utils/dateTime";

export function PriorityScoreCard({ trackingId }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [action, setAction] = useState("increase");
  const [updatedScore, setUpdatedScore] = useState("");
  const [reason, setReason] = useState("");
  const [showOverride, setShowOverride] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);
  const [feedbackErr, setFeedbackErr] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["complaintPriority", trackingId],
    queryFn: () => priorityApi.getComplaintPriority(trackingId),
    enabled: Boolean(trackingId),
    staleTime: 10000,
  });

  const recalcMut = useMutation({
    mutationFn: () => priorityApi.recalculateComplaint(trackingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["complaintPriority", trackingId] });
      queryClient.invalidateQueries({ queryKey: ["priorityDashboard"] });
      setFeedbackErr(null);
      setFeedbackMsg(t("priority.card.recalc_success", "Priority score recalculated from latest evidence & OSM places."));
    },
    onError: (e) => setFeedbackErr(e?.message || t("priority.card.recalc_error", "Failed to recalculate priority.")),
  });

  const overrideMut = useMutation({
    mutationFn: (payload) => priorityApi.overridePriority(trackingId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["complaintPriority", trackingId] });
      queryClient.invalidateQueries({ queryKey: ["priorityDashboard"] });
      setFeedbackErr(null);
      setFeedbackMsg(`Priority updated to ${res.effective_level} (${Math.round(res.effective_score)}/100). Original AI score preserved.`);
      setReason("");
      setUpdatedScore("");
      setShowOverride(false);
    },
    onError: (e) => setFeedbackErr(e?.message || t("priority.card.override_error", "Failed to save priority override.")),
  });

  const handleOverrideSubmit = (e) => {
    e.preventDefault();
    setFeedbackErr(null);
    setFeedbackMsg(null);
    if (!reason.trim() || reason.trim().length < 3) {
      setFeedbackErr(t("priority.card.reason_required", "Please enter a reason (at least 3 characters) for this priority review."));
      return;
    }
    const payload = { action, reason: reason.trim() };
    if (action !== "accept" && updatedScore !== "") {
      payload.updated_score = Number(updatedScore);
    }
    overrideMut.mutate(payload);
  };

  if (isLoading) {
    return (
      <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)]">
        <div className="text-xs text-slate-500 animate-pulse">{t("priority.card.loading", "Calculating AI Priority Score...")}</div>
      </section>
    );
  }

  if (isError || !data?.priority) {
    return (
      <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)]">
        <div className="text-xs text-slate-500">{t("priority.card.unavailable", "Priority score unavailable right now.")}</div>
      </section>
    );
  }

  const pr = data.priority;
  const eff = data.effective_priority || { score: pr.score, level: pr.level, override_applied: false };
  const ov = pr.officer_override || {};
  const nearby = data.nearby_sensitive_locations || pr.nearby_sensitive_locations || [];
  const history = data.history || [];

  return (
    <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-landing-navy leading-tight">
              {t("priority.card.title", "AI Priority Score")}
            </h2>
            <p className="text-[10px] text-slate-500">
              {t("priority.card.subtitle", { version: pr.algorithm_version || "2.0.0", defaultValue: "v{{version}} · LOW / MEDIUM / HIGH risk triage" })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <PriorityBadge level={eff.level} score={eff.score} size="md" />
          <button
            type="button"
            onClick={() => recalcMut.mutate()}
            disabled={recalcMut.isPending}
            title={t("priority.card.recalc_tooltip", "Recalculate priority score")}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalcMut.isPending ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Effective vs Original AI score when overridden */}
      {eff.override_applied && (
        <div className="rounded-xl bg-blue-50/90 border border-blue-200 px-3 py-2 text-[11px] text-blue-900 space-y-0.5">
          <div className="font-bold">
            {t("priority.card.override_applied", { score: Math.round(eff.score), level: t(`priority.levels.${eff.level}`, eff.level), defaultValue: "Officer Override Applied ({{score}}/100 {{level}})" })}
          </div>
          <div className="text-blue-700">
            {t("priority.card.original_preserved", "Original AI recommendation preserved:")} <strong>{Math.round(pr.score)}/100 ({t(`priority.levels.${pr.level}`, pr.level)})</strong>
            {ov.reason ? ` — "${ov.reason}"` : ""}
          </div>
        </div>
      )}

      {(pr.provisional || pr.review_required) && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {pr.review_required
              ? t("priority.card.provisional_review", "Provisional score — officer review recommended (missing or uncertain AI factor).")
              : t("priority.card.provisional_missing", "Provisional score — some optional context factors are missing (not defaulted to 0).")}
          </span>
        </div>
      )}

      {feedbackMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800">
          {feedbackMsg}
        </div>
      )}
      {feedbackErr && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800">
          {feedbackErr}
        </div>
      )}

      {/* Road Class, Traffic Provenance & Confidence Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{t("priority.card.road_type", "Road Type")}</div>
          <div className="font-display font-bold text-landing-navy truncate">
            {pr.road_classification?.road_class_label || t("priority.card.unknown", "Unknown")}
          </div>
          {pr.road_classification?.name && (
            <div className="text-[10px] text-slate-500 truncate">{pr.road_classification.name}</div>
          )}
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{t("priority.card.traffic_exposure", "Traffic Exposure")}</div>
          <div className="font-display font-bold text-landing-navy capitalize">
            {pr.traffic_exposure?.data_mode ? pr.traffic_exposure.data_mode.replace(/_/g, " ") : t("priority.card.unknown", "Unknown")}
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {pr.traffic_exposure?.measured_vehicles_per_hour != null
              ? `${Math.round(pr.traffic_exposure.measured_vehicles_per_hour)} veh/hr (verified)`
              : pr.traffic_exposure?.vehicle_exposure != null
              ? `Veh ${Math.round(pr.traffic_exposure.vehicle_exposure)} · Ped ${Math.round(pr.traffic_exposure.pedestrian_exposure ?? 0)} (proxy)`
              : t("priority.card.no_traffic_data", "No traffic data")}
          </div>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{t("priority.card.confidence", "Confidence")}</div>
          <div className="font-display font-bold text-landing-navy capitalize">
            {pr.assessment_confidence_band || "medium"}
            {pr.assessment_confidence != null ? ` (${Math.round(pr.assessment_confidence * 100)}%)` : ""}
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {pr.corroboration?.verified_report_count || 1} report(s) · {pr.corroboration?.unique_reporting_citizens ?? "—"} citizen(s)
          </div>
        </div>
      </div>

      <PriorityBreakdown
        factors={pr.factors}
        contributions={pr.contributions}
        evidence={pr.evidence}
        weights={pr.weights}
        missingFactors={pr.missing_factors || []}
      />

      {/* Nearby Sensitive OSM Locations */}
      <div className="pt-3 border-t border-slate-200/70 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-display font-bold text-landing-navy">
          <MapPin className="w-3.5 h-3.5 text-violet-600" />
          {t("priority.card.nearby_title", { count: nearby.length, defaultValue: "Nearby Sensitive Locations ({{count}})" })}
        </div>
        <NearbySensitiveLocations items={nearby} compact />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/70">
        <button
          type="button"
          onClick={() => setShowOverride((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] text-white text-xs font-display font-semibold shadow-2xs hover:opacity-95"
        >
          {showOverride ? t("priority.card.cancel_review", "Cancel Review") : t("priority.card.review_btn", "Review / Override Priority")}
        </button>
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
        >
          <History className="w-3.5 h-3.5" />
          {t("priority.card.audit_history", { count: history.length, defaultValue: "Audit History ({{count}})" })}
        </button>
      </div>

      {/* Officer Override Form */}
      {showOverride && (
        <form onSubmit={handleOverrideSubmit} className="rounded-2xl bg-slate-50/90 border border-slate-200 p-3.5 space-y-2.5 text-xs">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "accept", label: t("priority.card.accept_ai", "Accept AI"), icon: Check },
              { id: "increase", label: t("priority.card.increase", "Increase"), icon: ArrowUp },
              { id: "decrease", label: t("priority.card.decrease", "Decrease"), icon: ArrowDown },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAction(opt.id)}
                  className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl border font-semibold transition-colors ${
                    action === opt.id
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
          {action !== "accept" && (
            <input
              type="number"
              min="0"
              max="100"
              placeholder={t("priority.card.custom_score_placeholder", "Optional custom score (0–100)")}
              value={updatedScore}
              onChange={(e) => setUpdatedScore(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5"
            />
          )}
          <textarea
            rows={2}
            required
            placeholder={t("priority.card.reason_placeholder", "Mandatory reason for accepting or overriding AI priority...")}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5"
          />
          <button
            type="submit"
            disabled={overrideMut.isPending}
            className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold disabled:opacity-50"
          >
            {overrideMut.isPending ? t("priority.card.saving", "Saving...") : t("priority.card.save_decision", "Save Audited Priority Decision")}
          </button>
        </form>
      )}

      {/* Audit History */}
      {showHistory && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {history.length === 0 ? (
            <p className="text-[11px] text-slate-500 italic">{t("priority.card.no_history", "No priority history recorded yet.")}</p>
          ) : (
            history.map((h) => (
              <div key={h.history_id} className="rounded-xl bg-white/90 border border-slate-200 px-3 py-2 text-[11px] space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-slate-700">{h.event_type}</span>
                  <span className="text-[10px] text-slate-400">{formatIstDateTime(h.created_at)}</span>
                </div>
                <div className="text-slate-600">
                  {h.previous_score != null ? `${Math.round(h.previous_score)} (${h.previous_level})` : "—"} →{" "}
                  <strong>{h.new_score != null ? `${Math.round(h.new_score)} (${h.new_level})` : "—"}</strong>
                </div>
                {h.reason && <div className="text-[10px] text-slate-500">{h.reason}</div>}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
