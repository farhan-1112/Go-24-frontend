import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  Layers,
  Users,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  GitMerge,
  Scissors,
  MapPin,
  ArrowLeft,
  ExternalLink,
  Copy,
  FileStack,
  BarChart3,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  Building2,
  Calendar,
} from "lucide-react";
import { clusterApi } from "../../../api/clusterApi";
import { useAuth } from "../../../hooks/useAuth";
import { Badge } from "../../../components/ui/Badge";
import { useToast } from "../../../components/ui/Toast";
import { formatIstDateTime } from "../../../utils/dateTime";

const STATUS_LABELS = {
  submitted: "Submitted",
  under_review: "Under Review",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
  closed: "Closed",
};

const EMPTY_FILTERS = {
  category: "",
  status: "",
  locality: "",
  department: "",
  min_citizens: "",
  from_date: "",
  to_date: "",
};

function formatCategory(cat) {
  if (!cat) return "Other";
  return String(cat)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function AdminClustersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [analytics, setAnalytics] = useState(null);
  const [masters, setMasters] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedMaster, setSelectedMaster] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mergeTarget, setMergeTarget] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const [mergeReason, setMergeReason] = useState("");
  const [merging, setMerging] = useState(false);
  const [mergeFeedback, setMergeFeedback] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  const loadAll = useCallback(async (activeFilters = EMPTY_FILTERS) => {
    setLoading(true);
    setErr(null);
    const clean = Object.fromEntries(Object.entries(activeFilters).filter(([, v]) => v));
    try {
      const [a, m, s, al] = await Promise.all([
        clusterApi.getAnalytics(clean),
        clusterApi.listMasters(clean),
        clusterApi.listSuggestions(),
        clusterApi.listAlerts().catch(() => ({ items: [] })),
      ]);
      setAnalytics(a);
      setMasters(m.items || []);
      setSuggestions(s.items || []);
      setAlerts(al.items || []);
    } catch (e) {
      setErr(e?.message || "Failed to load duplicate clustering data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(EMPTY_FILTERS);
  }, [loadAll]);

  useEffect(() => {
    if (!selectedMaster) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedMaster(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedMaster]);

  const openClusterModal = async (masterId) => {
    setDetailLoading(true);
    setErr(null);
    try {
      const detail = await clusterApi.getMasterDetail(masterId);
      setSelectedMaster(detail);
    } catch (e) {
      setErr(e?.message || "Failed to load master complaint details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleInspect = async (master) => {
    const tids = master.associated_complaint_ids || [];
    if (tids.length === 1) {
      navigate(`/officer/complaints/${encodeURIComponent(tids[0])}`);
      return;
    }
    await openClusterModal(master.master_complaint_id);
  };

  const handleReview = async (trackingId, action) => {
    setMsg(null);
    setErr(null);
    try {
      await clusterApi.reviewSuggestion(trackingId, action, `Officer ${action} via dashboard`);
      setMsg(`Suggestion for ${trackingId} marked as ${action}ed.`);
      await loadAll();
    } catch (e) {
      setErr(e?.message || "Failed to review suggestion.");
    }
  };

  const handleSeparate = async (masterId, trackingId) => {
    setMsg(null);
    setErr(null);
    try {
      const res = await clusterApi.separateComplaint(masterId, trackingId, "Separated via dashboard");
      setMsg(`Separated ${trackingId} into new master ${res.new_master_id}.`);
      await openClusterModal(masterId);
      await loadAll();
    } catch (e) {
      setErr(e?.message || "Failed to separate complaint.");
    }
  };

  const handleStatusUpdate = async (masterId, newStatus) => {
    setMsg(null);
    setErr(null);
    try {
      await clusterApi.updateMasterStatus(masterId, newStatus, "Updated via cluster dashboard");
      setMsg(`Updated ${masterId} status to ${STATUS_LABELS[newStatus] || newStatus}.`);
      await openClusterModal(masterId);
      await loadAll();
    } catch (e) {
      setErr(e?.message || "Failed to update status.");
    }
  };

  const handleMergeMasters = async (e) => {
    e.preventDefault();
    setMergeFeedback(null);
    if (!mergeTarget || !mergeSource) {
      const m = "Please select both a target master and a source master to merge.";
      setMergeFeedback({ type: "error", text: m });
      toast.error(m);
      return;
    }
    if (mergeTarget === mergeSource) {
      const m = "Target and source must be two different master complaints.";
      setMergeFeedback({ type: "error", text: m });
      toast.error(m);
      return;
    }
    setMerging(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await clusterApi.mergeMasters(
        mergeTarget,
        mergeSource,
        mergeReason || "Merged via Issue Clusters dashboard"
      );
      const okText = `Merged ${res.archived_source} into ${res.merged_into} (${res.total_report_count} reports, ${res.unique_reporting_citizen_count} citizens).`;
      setMsg(okText);
      setMergeFeedback({ type: "success", text: okText });
      toast.success(okText);
      setMergeTarget("");
      setMergeSource("");
      setMergeReason("");
      await loadAll();
    } catch (e) {
      const errText = e?.message || "Failed to merge master complaints.";
      setErr(errText);
      setMergeFeedback({ type: "error", text: errText });
      toast.error(errText);
    } finally {
      setMerging(false);
    }
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    void loadAll(EMPTY_FILTERS);
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);
  const markers = analytics?.map_markers || [];
  const getStatusLabel = (st) => t(`clusters.statuses.${st}`, STATUS_LABELS[st] || formatCategory(st));

  const backPath = user?.role === "admin" ? "/admin/dashboard" : "/officer/dashboard";
  const backLabel =
    user?.role === "admin"
      ? t("clusters.back_admin", "Back to Command Center")
      : t("clusters.back_officer", "Back to Officer Dashboard");

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)]">
      {/* Subtle Ambient Background Blur Glows */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-32 -right-24 w-96 h-96 rounded-full bg-emerald-200/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-10 left-1/3 w-80 h-80 rounded-full bg-blue-100/30 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        {/* Navy-to-Royal-Blue Hero Console Banner */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] p-5 sm:p-6 shadow-[0_20px_48px_rgba(11,43,102,0.20)] border border-white/20">
          <div
            className="pointer-events-none absolute -bottom-14 -left-10 w-60 h-32 rounded-full bg-emerald-400/25 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-12 -right-8 w-64 h-32 rounded-full bg-emerald-400/20 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0 shadow-inner">
                <GitMerge className="w-7 h-7" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Link
                    to={backPath}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-display font-semibold bg-white/15 hover:bg-white/25 text-blue-50 border border-white/20 transition-colors"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    {backLabel}
                  </Link>
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider bg-emerald-100/95 text-emerald-900 border border-emerald-200 shadow-2xs">
                    {t("clusters.badge", "AI Issue Clustering")}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-snug">
                  {t("clusters.title", "Intelligent Duplicate Detection")}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5 max-w-2xl">
                  {t("clusters.subtitle", "One master complaint per physical civic issue — grouping duplicate reports while tracking unique reporting citizens.")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/95 backdrop-blur-md hover:bg-white border border-white/80 text-xs sm:text-sm font-display font-bold text-landing-navy shadow-md transition-all shrink-0 disabled:opacity-70"
            >
              <RefreshCw className={`w-4 h-4 text-blue-700 ${loading ? "animate-spin" : ""}`} />
              <span>{t("clusters.refresh", "Refresh Data")}</span>
            </button>
          </div>
        </section>

        {/* Feedback Banners */}
        {msg && (
          <div className="glass-panel rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="text-emerald-600 hover:text-emerald-900"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {err && (
          <div className="glass-panel rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-medium text-rose-800 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{err}</span>
            </div>
            <button
              type="button"
              onClick={() => setErr(null)}
              className="text-rose-600 hover:text-rose-900"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 5 Frosted Glass KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] relative overflow-hidden flex items-center gap-3.5">
            <div className="pointer-events-none absolute -bottom-5 -right-5 w-20 h-20 rounded-full bg-blue-100/70 blur-xl" aria-hidden="true" />
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0 relative z-10">
              <FileStack className="w-5 h-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="font-display text-xl font-bold text-landing-navy leading-tight">
                {analytics?.total_complaint_reports ?? 0}
              </div>
              <div className="text-[11px] text-slate-600 font-medium truncate">{t("clusters.kpi_total_reports", "Total Reports")}</div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] relative overflow-hidden flex items-center gap-3.5">
            <div className="pointer-events-none absolute -bottom-5 -right-5 w-20 h-20 rounded-full bg-indigo-100/70 blur-xl" aria-hidden="true" />
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0 relative z-10">
              <Layers className="w-5 h-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="font-display text-xl font-bold text-indigo-700 leading-tight">
                {analytics?.unique_physical_civic_problems ?? 0}
              </div>
              <div className="text-[11px] text-slate-600 font-medium truncate">{t("clusters.kpi_unique_issues", "Unique Issues")}</div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] relative overflow-hidden flex items-center gap-3.5">
            <div className="pointer-events-none absolute -bottom-5 -right-5 w-20 h-20 rounded-full bg-amber-100/75 blur-xl" aria-hidden="true" />
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0 relative z-10">
              <Copy className="w-5 h-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="font-display text-xl font-bold text-amber-700 leading-tight">
                {analytics?.duplicate_reports_grouped ?? 0}
              </div>
              <div className="text-[11px] text-slate-600 font-medium truncate">{t("clusters.kpi_duplicates_grouped", "Duplicates Grouped")}</div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] relative overflow-hidden flex items-center gap-3.5">
            <div className="pointer-events-none absolute -bottom-5 -right-5 w-20 h-20 rounded-full bg-emerald-100/80 blur-xl" aria-hidden="true" />
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0 relative z-10">
              <Users className="w-5 h-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="font-display text-xl font-bold text-emerald-700 leading-tight">
                {analytics?.unique_reporting_citizens ?? 0}
              </div>
              <div className="text-[11px] text-slate-600 font-medium truncate">{t("clusters.kpi_reporting_citizens", "Reporting Citizens")}</div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] relative overflow-hidden flex items-center gap-3.5 col-span-2 sm:col-span-1">
            <div className="pointer-events-none absolute -bottom-5 -right-5 w-20 h-20 rounded-full bg-purple-100/75 blur-xl" aria-hidden="true" />
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0 relative z-10">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="font-display text-xl font-bold text-landing-navy leading-tight">
                {analytics?.avg_reports_per_physical_issue ?? 0}
              </div>
              <div className="text-[11px] text-slate-600 font-medium truncate">{t("clusters.kpi_avg_reports", "Avg Reports / Issue")}</div>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 -mt-2 px-1">
          {t("clusters.citizens_note", "Unique reporting citizens counts distinct authenticated submitters only — not total estimated affected population.")}
        </p>

        {/* Officer Repeat-Issue Alerts (3+ reports on same physical problem) */}
        {alerts.length > 0 && (
          <div className="glass-panel rounded-3xl border border-rose-200/90 ring-1 ring-rose-100 bg-rose-50/75 p-5 space-y-3 shadow-[0_8px_24px_rgba(190,18,60,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-rose-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                </span>
                {t("clusters.alerts_title", { count: alerts.length, defaultValue: "Officer Repeat-Issue Alerts ({{count}})" })}
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold uppercase tracking-wider border border-rose-200">
                {t("clusters.priority_attention", "Priority Attention")}
              </span>
            </div>
            <div className="space-y-2">
              {alerts.map((al) => (
                <div
                  key={al.alert_key}
                  className="bg-white/95 rounded-2xl border border-rose-200/80 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void openClusterModal(al.master_complaint_id)}
                      className="font-mono font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-full transition-colors"
                    >
                      {al.master_complaint_id}
                    </button>
                    <span className="text-slate-800 font-medium">{al.message}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold uppercase text-[10px] border border-rose-200">
                    {al.severity_notice || "high"} · {al.total_report_count} reports
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pending Duplicate Suggestions */}
        {suggestions.length > 0 && (
          <div className="glass-panel rounded-3xl border border-amber-200/90 ring-1 ring-amber-100 bg-amber-50/70 p-5 space-y-3 shadow-[0_8px_24px_rgba(217,119,6,0.06)]">
            <h2 className="font-display text-base font-bold text-amber-900 flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center">
                <GitMerge className="w-4 h-4 text-amber-700" />
              </span>
              {t("clusters.suggestions_title", { count: suggestions.length, defaultValue: "Pending Duplicate Suggestions ({{count}})" })}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {suggestions.map((s) => (
                <div
                  key={s.tracking_id}
                  className="bg-white/95 rounded-2xl border border-amber-200/80 p-4 text-xs space-y-2.5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono font-bold text-landing-navy flex items-center gap-1.5 flex-wrap">
                      <Link
                        to={`/officer/complaints/${encodeURIComponent(s.tracking_id)}`}
                        className="text-blue-700 hover:underline inline-flex items-center gap-1"
                      >
                        {s.tracking_id}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <span className="text-slate-400">↔</span>
                      <button
                        type="button"
                        onClick={() => void openClusterModal(s.suggested_master_id)}
                        className="text-indigo-700 hover:underline"
                      >
                        {s.suggested_master_id}
                      </button>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] border border-amber-200">
                      {Math.round((s.scores?.combined_score || 0) * 100)}% Match
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100">
                      Dist: <strong>{s.scores?.distance_m ?? "—"}m</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100">
                      Img: <strong>{Math.round((s.scores?.image_similarity || 0) * 100)}%</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100">
                      Txt: <strong>{Math.round((s.scores?.text_similarity || 0) * 100)}%</strong>
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleReview(s.tracking_id, "confirm")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" /> {t("clusters.confirm_duplicate", "Confirm Duplicate")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReview(s.tracking_id, "reject")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-300 text-rose-700 font-semibold transition-colors"
                    >
                      <X className="w-3.5 h-3.5" /> {t("clusters.reject_btn", "Reject")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Frosted Glass Filter Bar */}
        <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 shadow-[0_8px_24px_rgba(15,42,92,0.04)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-landing-navy">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              {t("clusters.filters_title", "Filter Master Complaints")}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t("clusters.reset_filters", "Reset Filters")}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
            <select
              value={filters.category}
              onChange={(e) => {
                const next = { ...filters, category: e.target.value };
                setFilters(next);
                void loadAll(next);
              }}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">All Categories</option>
              <option value="pothole">Pothole</option>
              <option value="garbage">Garbage</option>
              <option value="water_supply">Water Supply</option>
              <option value="streetlight">Streetlight</option>
              <option value="drainage">Drainage</option>
            </select>
            <select
              value={filters.status}
              onChange={(e) => {
                const next = { ...filters, status: e.target.value };
                setFilters(next);
                void loadAll(next);
              }}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select
              value={filters.department}
              onChange={(e) => {
                const next = { ...filters, department: e.target.value };
                setFilters(next);
                void loadAll(next);
              }}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              <option value="">All Departments</option>
              <option value="ROADS">ROADS</option>
              <option value="SANITATION">SANITATION</option>
              <option value="DRAINAGE">DRAINAGE</option>
              <option value="STREETLIGHT">STREETLIGHT</option>
              <option value="WATER">WATER</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder="Min citizens"
              value={filters.min_citizens}
              onChange={(e) => setFilters({ ...filters, min_citizens: e.target.value })}
              onBlur={() => void loadAll(filters)}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
            <input
              type="date"
              aria-label="From date"
              value={filters.from_date}
              onChange={(e) => {
                const next = { ...filters, from_date: e.target.value };
                setFilters(next);
                void loadAll(next);
              }}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
            <input
              type="date"
              aria-label="To date"
              value={filters.to_date}
              onChange={(e) => {
                const next = { ...filters, to_date: e.target.value };
                setFilters(next);
                void loadAll(next);
              }}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
            <input
              type="text"
              placeholder="Locality..."
              value={filters.locality}
              onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
              onBlur={() => void loadAll(filters)}
              className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 col-span-2 sm:col-span-1"
            />
          </div>
        </div>

        {/* Master Complaints Table */}
        <div className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_32px_rgba(15,42,92,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2 bg-white/55">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-landing-navy leading-tight">
                  {t("clusters.table_title", "Master Complaints")}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {t("clusters.table_hint", "Click Inspect to open the full complaint, or click a Master ID to manage the cluster.")}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-blue-800 text-[11px] font-bold">
              {masters.length} {masters.length === 1 ? t("clusters.issue_singular", "issue") : t("clusters.issue_plural", "issues")}
            </span>
          </div>

          {loading && masters.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">{t("clusters.loading_masters", "Loading master complaints...")}</div>
          ) : masters.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Layers className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-display font-bold text-landing-navy">
                {t("clusters.empty_title", "No master complaints match your filters")}
              </p>
              <p className="text-xs text-slate-500">
                {t("clusters.empty_subtitle", "Newly filed complaints are automatically clustered in the background.")}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3 text-left">{t("clusters.col_master_id", "Master ID")}</th>
                    <th className="px-4 py-3 text-left">{t("clusters.col_category", "Category")}</th>
                    <th className="px-4 py-3 text-left">{t("clusters.col_locality", "Locality")}</th>
                    <th className="px-4 py-3 text-left">{t("clusters.col_department", "Department")}</th>
                    <th className="px-4 py-3 text-center">{t("clusters.col_reports", "Reports")}</th>
                    <th className="px-4 py-3 text-center">{t("clusters.col_citizens", "Citizens")}</th>
                    <th className="px-4 py-3 text-left">{t("clusters.col_status", "Status")}</th>
                    <th className="px-5 py-3 text-right">{t("clusters.col_details", "Details")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 bg-white/60">
                  {masters.map((m) => {
                    const tids = m.associated_complaint_ids || [];
                    const isSingle = tids.length === 1;
                    const isRepeat = (m.total_report_count || 0) >= 3;
                    return (
                      <tr
                        key={m.master_complaint_id}
                        className="hover:bg-blue-50/45 transition-colors group"
                      >
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void openClusterModal(m.master_complaint_id)}
                            className="font-mono font-bold text-blue-800 bg-blue-50/90 hover:bg-blue-100 border border-blue-200/80 px-2.5 py-1 rounded-full transition-colors"
                            title="Manage master complaint cluster"
                          >
                            {m.master_complaint_id}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-display font-semibold text-landing-navy">
                            {formatCategory(m.primary_category)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {m.locality || "Mysuru"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100/90 border border-slate-200/80 text-slate-700 font-semibold text-[11px]">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            {m.responsible_department || "GENERAL"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full font-bold border ${
                              isRepeat
                                ? "bg-rose-100 text-rose-800 border-rose-200"
                                : "bg-blue-50 text-blue-800 border-blue-200/80"
                            }`}
                          >
                            {m.total_report_count}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <Users className="w-3 h-3 text-emerald-600" />
                            {m.unique_reporting_citizen_count}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <Badge variant={m.current_status}>
                            {getStatusLabel(m.current_status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleInspect(m)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#0A2049] hover:to-[#1E40AF] text-white font-display font-semibold shadow-2xs transition-all"
                              title={
                                isSingle
                                  ? `Open complaint ${tids[0]}`
                                  : `Inspect all ${tids.length} grouped complaints`
                              }
                            >
                              <span>{t("clusters.inspect_btn", "Inspect")}</span>
                              <ExternalLink className="w-3 h-3 opacity-90" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void openClusterModal(m.master_complaint_id)}
                              className="p-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-landing-navy transition-colors"
                              title="Manage cluster status & linked reports"
                              aria-label={`Manage ${m.master_complaint_id}`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Master Issues Map */}
        <div className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_32px_rgba(15,42,92,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2 bg-white/55">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-landing-navy leading-tight">
                  {t("clusters.map_title", "Master Civic Issues Map")}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {t("clusters.map_subtitle", "One marker per unique physical problem — marker size scales with report count.")}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] font-bold">
              {t("clusters.locations_count", { count: markers.length, defaultValue: "{{count}} locations" })}
            </span>
          </div>
          <div className="h-80 w-full relative z-0">
            <MapContainer center={[12.2958, 76.6394]} zoom={12} style={{ height: "100%", width: "100%" }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap contributors"
              />
              {markers.map((mk) => (
                <CircleMarker
                  key={mk.master_complaint_id}
                  center={[mk.lat, mk.lng]}
                  radius={Math.min(20, 7 + mk.total_report_count * 2)}
                  pathOptions={{
                    color: mk.status === "resolved" ? "#059669" : "#1d4ed8",
                    fillOpacity: 0.55,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <div className="font-mono font-bold">{mk.master_complaint_id}</div>
                      <div className="capitalize">{formatCategory(mk.category)} · {mk.locality}</div>
                      <div>
                        Reports: <strong>{mk.total_report_count}</strong> · Citizens:{" "}
                        <strong>{mk.unique_reporting_citizen_count}</strong>
                      </div>
                      <div>
                        Status: <strong>{STATUS_LABELS[mk.status] || formatCategory(mk.status)}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => void openClusterModal(mk.master_complaint_id)}
                        className="mt-1 text-blue-700 font-semibold hover:underline"
                      >
                        {t("clusters.view_linked", "View linked complaints →")}
                      </button>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Merge Two Master Complaints */}
        {masters.length >= 2 && (
          <form
            onSubmit={handleMergeMasters}
            className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 shadow-[0_8px_24px_rgba(15,42,92,0.04)] space-y-3"
          >
            <div className="flex items-center gap-2 font-display text-sm font-bold text-landing-navy">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <GitMerge className="w-4 h-4" />
              </div>
              <div>
                <div>{t("clusters.merge_title", "Merge Two Master Complaints")}</div>
                <div className="text-[11px] font-sans font-normal text-slate-500">
                  {t("clusters.merge_subtitle", "Manually combine two clusters that represent the same physical problem (audited).")}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {t("clusters.merge_target", "Target (keep)")}
                </label>
                <select
                  value={mergeTarget}
                  onChange={(e) => setMergeTarget(e.target.value)}
                  className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                >
                  <option value="">{t("clusters.select_target", "Select target...")}</option>
                  {masters.map((m) => (
                    <option key={`t-${m.master_complaint_id}`} value={m.master_complaint_id}>
                      {m.master_complaint_id} ({formatCategory(m.primary_category)}, {m.total_report_count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {t("clusters.merge_source", "Source (merge into target)")}
                </label>
                <select
                  value={mergeSource}
                  onChange={(e) => setMergeSource(e.target.value)}
                  className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                >
                  <option value="">{t("clusters.select_source", "Select source...")}</option>
                  {masters.map((m) => (
                    <option key={`s-${m.master_complaint_id}`} value={m.master_complaint_id}>
                      {m.master_complaint_id} ({formatCategory(m.primary_category)}, {m.total_report_count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {t("clusters.audit_reason", "Audit Reason (optional)")}
                </label>
                <input
                  type="text"
                  placeholder={t("clusters.audit_reason_placeholder", "Why are these the same physical issue?")}
                  value={mergeReason}
                  onChange={(e) => setMergeReason(e.target.value)}
                  className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={merging || !mergeTarget || !mergeSource || mergeTarget === mergeSource}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#0A2049] hover:to-[#1E40AF] text-white font-display font-bold shadow-xs transition-all disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {merging ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>{t("clusters.merging", "Merging...")}</span>
                    </>
                  ) : (
                    <>
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>{t("clusters.merge_btn", "Merge Masters")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            {mergeTarget && mergeSource && mergeTarget === mergeSource && (
              <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Target and source must be two different master complaints.
              </p>
            )}
            {mergeFeedback && (
              <div
                className={`text-xs font-medium rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                  mergeFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                <span>{mergeFeedback.text}</span>
                <button
                  type="button"
                  onClick={() => setMergeFeedback(null)}
                  className="opacity-70 hover:opacity-100"
                  aria-label="Dismiss merge status"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </form>
        )}
      </div>

      {/* Frosted Modal for Master Complaint Details */}
      {(selectedMaster || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm"
          onClick={() => setSelectedMaster(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-3xl bg-white/95 backdrop-blur-xl border border-white shadow-[0_24px_64px_rgba(11,43,102,0.28)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading && !selectedMaster ? (
              <div className="p-10 text-center text-sm text-slate-600">Loading cluster details...</div>
            ) : (
              <>
                <div className="bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sm font-bold bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full">
                        {selectedMaster.master_complaint_id}
                      </span>
                      <Badge variant={selectedMaster.current_status} size="sm">
                        {STATUS_LABELS[selectedMaster.current_status] ||
                          formatCategory(selectedMaster.current_status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-blue-100">
                      {formatCategory(selectedMaster.primary_category)} · {selectedMaster.locality || "Mysuru"} ·{" "}
                      {selectedMaster.responsible_department || "GENERAL"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMaster.current_status}
                      onChange={(e) =>
                        void handleStatusUpdate(selectedMaster.master_complaint_id, e.target.value)
                      }
                      aria-label="Update master status"
                      className="text-xs font-semibold rounded-xl bg-white text-slate-800 px-3 py-1.5 border border-white/80"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSelectedMaster(null)}
                      className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors"
                      aria-label="Close modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="px-6 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span>
                    Reports: <strong className="text-landing-navy">{selectedMaster.total_report_count}</strong>
                  </span>
                  <span>
                    Unique Citizens:{" "}
                    <strong className="text-emerald-700">
                      {selectedMaster.unique_reporting_citizen_count}
                    </strong>
                  </span>
                </div>

                <div className="p-6 overflow-y-auto space-y-3">
                  {(selectedMaster.associated_complaints || []).map((c) => (
                    <div
                      key={c.tracking_id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2.5 hover:border-blue-300/80 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs text-blue-900 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
                            {c.tracking_id}
                          </span>
                          <Badge variant={c.status} size="sm">
                            {STATUS_LABELS[c.status] || formatCategory(c.status)}
                          </Badge>
                          <span className="text-xs font-display font-semibold text-slate-700">
                            {formatCategory(c.category)}
                          </span>
                        </div>
                        {c.created_at && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="w-3 h-3" />
                            {formatIstDateTime(c.created_at)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {c.description || "No description provided."}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        <Link
                          to={`/officer/complaints/${encodeURIComponent(c.tracking_id)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#0A2049] hover:to-[#1E40AF] text-white text-xs font-display font-semibold shadow-2xs transition-all"
                        >
                          <span>Open Complete Complaint</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        {(selectedMaster.associated_complaints || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleSeparate(selectedMaster.master_complaint_id, c.tracking_id)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 transition-colors"
                          >
                            <Scissors className="w-3 h-3" /> Separate into New Master
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
