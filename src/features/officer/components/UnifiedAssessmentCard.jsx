import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BrainCircuit,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  GitMerge,
  Gauge,
  Eye,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Info,
} from "lucide-react";
import { officerApi } from "../../../api/officerApi";

const STATUS_BADGE = {
  COMPLETE: "bg-emerald-100 text-emerald-900 border-emerald-300",
  PARTIAL: "bg-amber-100 text-amber-900 border-amber-300",
  MANUAL_REVIEW_REQUIRED: "bg-orange-100 text-orange-900 border-orange-300",
  CRITICAL_INTEGRITY_ALERT: "bg-rose-100 text-rose-900 border-rose-300",
};

const MODULE_META = [
  { key: "ai_vision", label: "1. AI Vision", icon: Eye, color: "text-violet-700 bg-violet-50 border-violet-200" },
  { key: "evidence_integrity", label: "2. Evidence Integrity", icon: ShieldCheck, color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { key: "duplicate_detection", label: "3. Duplicate Detection", icon: GitMerge, color: "text-blue-700 bg-blue-50 border-blue-200" },
  { key: "priority_scorer", label: "4. Priority Scorer", icon: Gauge, color: "text-orange-700 bg-orange-50 border-orange-200" },
];

function formatLabel(val) {
  if (!val) return "Unavailable";
  return String(val)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function UnifiedAssessmentCard({ trackingId }) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["unifiedAssessment", trackingId],
    queryFn: () => officerApi.getUnifiedAssessment(trackingId),
    enabled: Boolean(trackingId),
    staleTime: 15000,
  });

  const recomputeMut = useMutation({
    mutationFn: () => officerApi.recomputeUnifiedAssessment(trackingId),
    onSuccess: (res) => {
      queryClient.setQueryData(["unifiedAssessment", trackingId], res);
    },
  });

  if (isLoading) {
    return (
      <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)]">
        <div className="text-xs text-slate-500 animate-pulse">
          Loading Go-24 Unified AI Complaint Assessment...
        </div>
      </section>
    );
  }

  const ua = data?.unified_complaint_assessment;
  if (isError || !ua) {
    return (
      <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)]">
        <div className="text-xs text-slate-500">
          Unified AI complaint assessment is currently unavailable. Individual module cards remain active below.
        </div>
      </section>
    );
  }

  const statusCls = STATUS_BADGE[ua.final_assessment_status] || STATUS_BADGE.PARTIAL;
  const modules = ua.module_results || {};
  const isCritical = ua.final_assessment_status === "CRITICAL_INTEGRITY_ALERT";

  return (
    <section className="glass-panel p-5 sm:p-6 rounded-3xl border border-white/95 ring-1 ring-blue-200/70 shadow-[0_16px_44px_rgba(15,42,92,0.09)] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0A2B66] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-md">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-landing-navy tracking-tight">
                GO-24 Unified AI Complaint Assessment
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-display font-bold uppercase tracking-wider ${statusCls}`}
              >
                {formatLabel(ua.final_assessment_status)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Assessment <span className="font-mono font-semibold">{ua.final_assessment_id}</span> · v
              {ua.assessment_version}
              {data?.history_count > 0 ? ` (${data.history_count} prior version${data.history_count === 1 ? "" : "s"})` : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => recomputeMut.mutate()}
          disabled={recomputeMut.isPending}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-display font-semibold text-landing-navy shadow-2xs disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${recomputeMut.isPending ? "animate-spin" : ""}`} />
          <span>{recomputeMut.isPending ? "Recomputing..." : "Recompute"}</span>
        </button>
      </div>

      {/* Critical SHA-256 Tamper Alert */}
      {isCritical && (
        <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-900 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <strong>Critical Evidence Integrity Failure:</strong> SHA-256 hash mismatch detected. Do
            not treat the stored file as authentic or close this complaint until investigated.
          </div>
        </div>
      )}

      {/* 4 Primary Consolidated Tiles (Never averaged together!) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white/90 border border-slate-200/80 p-3.5 space-y-1">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-500">
            Detected Issue
          </div>
          <div className="font-display text-sm font-bold text-landing-navy capitalize">
            {formatLabel(ua.detected_category)}
          </div>
          <div className="text-[11px] text-slate-600">
            {ua.vision_confidence != null
              ? `${Math.round(ua.vision_confidence * 100)}% vision confidence`
              : "Confidence unavailable"}
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 border border-slate-200/80 p-3.5 space-y-1">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-500">
            Final Priority
          </div>
          <div className="font-display text-sm font-bold text-landing-navy">
            {ua.priority_level || "UNAVAILABLE"}
            {ua.priority_score != null ? ` (${Math.round(ua.priority_score)}/100)` : ""}
          </div>
          <div className="text-[11px] text-slate-600">Independent of evidence score</div>
        </div>

        <div className="rounded-2xl bg-white/90 border border-slate-200/80 p-3.5 space-y-1">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-500">
            Evidence Integrity
          </div>
          <div className="font-display text-sm font-bold text-landing-navy">
            {ua.evidence_integrity_score != null
              ? `${Math.round(ua.evidence_integrity_score)}/100`
              : "Unavailable"}
          </div>
          <div className="text-[11px] text-slate-600 truncate">
            {ua.evidence_integrity_status || "UNAVAILABLE"}
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 border border-slate-200/80 p-3.5 space-y-1">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-500">
            Duplicate / Impact
          </div>
          <div className="font-display text-sm font-bold text-landing-navy">
            {ua.related_complaint_count != null
              ? `${ua.related_complaint_count} report${ua.related_complaint_count === 1 ? "" : "s"}`
              : "Unavailable"}
          </div>
          <div className="text-[11px] text-slate-600 truncate">
            {formatLabel(ua.duplicate_status)}
            {ua.affected_citizen_count != null ? ` · ${ua.affected_citizen_count} citizen(s)` : ""}
          </div>
        </div>
      </div>

      {/* Deterministic Recommended Action */}
      <div
        className={`rounded-2xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
          isCritical
            ? "bg-rose-50/90 border-rose-200 text-rose-900"
            : ua.final_assessment_status === "COMPLETE"
            ? "bg-emerald-50/85 border-emerald-200 text-emerald-950"
            : "bg-amber-50/90 border-amber-200 text-amber-950"
        }`}
      >
        {isCritical ? (
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        ) : ua.final_assessment_status === "COMPLETE" ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="space-y-0.5">
          <div className="font-display font-bold">
            Recommended Action: {ua.final_recommendation}
          </div>
          <p className="text-[11px] opacity-85">{ua.explanation}</p>
        </div>
      </div>

      {/* Missing Modules Warning */}
      {ua.missing_module_results && ua.missing_module_results.length > 0 && (
        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          <strong>Missing / unavailable modules:</strong> {ua.missing_module_results.join(", ")}. Scores
          were not fabricated.
        </div>
      )}

      {/* Risk Flags */}
      {ua.risk_flags && ua.risk_flags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ua.risk_flags.map((fl) => (
            <span
              key={fl}
              className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700"
            >
              {fl}
            </span>
          ))}
        </div>
      )}

      {/* 4 Expandable Underlying Module Breakdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        {MODULE_META.map((m) => {
          const Icon = m.icon;
          const mod = modules[m.key] || {};
          const isOpen = expanded === m.key;
          const isAvail = mod.evaluation_status === "EVALUATED";
          return (
            <div key={m.key} className="rounded-2xl border border-slate-200/80 bg-white/85 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : m.key)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${m.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-display text-xs font-bold text-landing-navy truncate">
                    {m.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      isAvail
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {isAvail ? "Evaluated" : "Unavailable"}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="px-3 pb-3 pt-1 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
                  <p>{mod.explanation || "No additional details recorded."}</p>
                  {mod.model_version && (
                    <div className="text-[10px] text-slate-400 font-mono">
                      Model / Engine: {mod.model_version}
                    </div>
                  )}
                  {mod.warning_flags && mod.warning_flags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {mod.warning_flags.map((wf) => (
                        <span
                          key={wf}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200"
                        >
                          {wf}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-400 italic">
        {ua.authority_notice || "Advisory consolidated assessment only; human municipal officer remains authoritative."}
      </p>
    </section>
  );
}
