import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Gauge,
  RefreshCw,
  ArrowLeft,
  Flame,
  Layers,
  MapPin,
  Filter,
  ExternalLink,
  AlertTriangle,
  Users,
  Clock,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { priorityApi } from "../../../api/priorityApi";
import { useAuth } from "../../../hooks/useAuth";
import { PriorityBadge } from "../../../components/priority/PriorityBadge";
import { PriorityBreakdown } from "../../../components/priority/PriorityBreakdown";
import { PriorityMap } from "../../../components/priority/PriorityMap";
import { NearbySensitiveLocations } from "../../../components/priority/NearbySensitiveLocations";

export function PriorityDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);

  const [filters, setFilters] = useState({
    level: "",
    category: "",
    resolved_state: "",
    sort_by: "priority_desc",
    deduplicate_masters: true,
  });

  const [showClustering, setShowClustering] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showSensitive, setShowSensitive] = useState(true);
  const [showProximityBands, setShowProximityBands] = useState(true);

  const [selected, setSelected] = useState(null);
  const [sensitivePlaces, setSensitivePlaces] = useState([]);

  const loadDashboard = useCallback(async (activeFilters) => {
    setLoading(true);
    setErr(null);
    const params = {
      sort_by: activeFilters.sort_by,
      deduplicate_masters: activeFilters.deduplicate_masters,
    };
    if (activeFilters.level) params.level = activeFilters.level;
    if (activeFilters.category) params.category = activeFilters.category;
    if (activeFilters.resolved_state) params.resolved_state = activeFilters.resolved_state;

    try {
      const res = await priorityApi.getDashboard(params);
      setData(res);
      setSelected((prev) => {
        if (prev) return prev;
        if (res.items?.length > 0) {
          return res.items.find((i) => i.has_valid_gps) || res.items[0];
        }
        return prev;
      });
    } catch (e) {
      setErr(e?.message || t("priority.dashboard.load_error", "Failed to load AI Priority Dashboard."));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadDashboard(filters);
  }, [loadDashboard, filters]);

  useEffect(() => {
    if (!selected?.has_valid_gps) {
      setSensitivePlaces([]);
      return;
    }
    let cancelled = false;
    priorityApi
      .getSensitiveLocations(selected.lat, selected.lng, 500)
      .then((res) => {
        if (!cancelled) setSensitivePlaces(res.items || []);
      })
      .catch(() => {
        if (!cancelled) setSensitivePlaces([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selected?.tracking_id, selected?.lat, selected?.lng, selected?.has_valid_gps]);

  const handleRecalculateAll = async () => {
    setRecalculating(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await priorityApi.recalculateAllActive();
      setMsg(`Recalculated ${res.updated}/${res.scanned} active complaints (errors: ${res.errors}).`);
      await loadDashboard(filters);
    } catch (e) {
      setErr(e?.message || t("priority.dashboard.recalc_error", "Failed to recalculate active complaints."));
    } finally {
      setRecalculating(false);
    }
  };

  const applyFilter = (patch) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    void loadDashboard(next);
  };

  const summary = data?.summary || { TOTAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const items = data?.items || [];
  const markers = data?.map_markers || [];
  const backPath = user?.role === "admin" ? "/admin/dashboard" : "/officer/dashboard";
  const backLabel = user?.role === "admin" ? t("priority.dashboard.back_admin", "Back to Command Center") : t("priority.dashboard.back_officer", "Back to Officer Dashboard");

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)]">
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-32 -right-24 w-96 h-96 rounded-full bg-emerald-200/30 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        {/* Hero Banner */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] p-5 sm:p-6 shadow-[0_20px_48px_rgba(11,43,102,0.20)] border border-white/20">
          <div className="pointer-events-none absolute -bottom-14 -left-10 w-60 h-32 rounded-full bg-orange-400/20 blur-2xl" aria-hidden="true" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-orange-500/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0 shadow-inner">
                <Gauge className="w-7 h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Link
                    to={backPath}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-display font-semibold bg-white/15 hover:bg-white/25 text-blue-50 border border-white/20"
                  >
                    <ArrowLeft className="w-3 h-3" /> {backLabel}
                  </Link>
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider bg-amber-100/95 text-amber-900 border border-amber-200">
                    {t("priority.dashboard.badge", "Leaflet + OpenStreetMap")}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-snug">
                  {t("priority.dashboard.title", "AI Complaint Priority Scorer & Map")}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5 max-w-2xl">
                  {t("priority.dashboard.subtitle", "Location-aware LOW / MEDIUM / HIGH risk scoring combining severity, road class & traffic exposure, sensitive facility access zones, residential exposure, safety consequences & duration.")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRecalculateAll}
                disabled={recalculating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-display font-bold shadow-md disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${recalculating ? "animate-spin" : ""}`} />
                {recalculating ? t("priority.dashboard.recalculating", "Recalculating...") : t("priority.dashboard.recalc_active", "Recalculate Active")}
              </button>
              <button
                type="button"
                onClick={() => void loadDashboard(filters)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white text-xs sm:text-sm font-display font-bold text-landing-navy shadow-md"
              >
                <RefreshCw className={`w-4 h-4 text-blue-700 ${loading ? "animate-spin" : ""}`} />
                {t("priority.dashboard.refresh", "Refresh")}
              </button>
            </div>
          </div>
        </section>

        {msg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {msg}
          </div>
        )}
        {err && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" /> {err}
          </div>
        )}

        {/* 4 KPI Summary Cards (Strictly 3 Risk Levels: LOW / MEDIUM / HIGH) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: t("priority.dashboard.kpi_total", "Total Shown"), value: summary.TOTAL, cls: "text-landing-navy", icon: Layers, iconCls: "bg-blue-50 text-blue-600 border-blue-100", filter: "" },
            { label: t("priority.dashboard.kpi_high", "High Risk (70–100)"), value: summary.HIGH, cls: "text-rose-700", icon: Flame, iconCls: "bg-rose-50 text-rose-600 border-rose-100", filter: "HIGH" },
            { label: t("priority.dashboard.kpi_medium", "Medium Risk (35–69)"), value: summary.MEDIUM, cls: "text-amber-700", icon: ShieldAlert, iconCls: "bg-amber-50 text-amber-600 border-amber-100", filter: "MEDIUM" },
            { label: t("priority.dashboard.kpi_low", "Low Risk (0–34)"), value: summary.LOW, cls: "text-emerald-700", icon: CheckCircle2, iconCls: "bg-emerald-50 text-emerald-600 border-emerald-100", filter: "LOW" },
          ].map((kpi) => {
            const Icon = kpi.icon;
            const active = filters.level === kpi.filter && kpi.filter !== "";
            return (
              <button
                key={kpi.label}
                type="button"
                onClick={() => applyFilter({ level: filters.level === kpi.filter ? "" : kpi.filter })}
                className={`glass-panel text-left rounded-2xl border p-4 shadow-[0_8px_24px_rgba(15,42,92,0.05)] flex items-center gap-3 transition-all ${
                  active ? "border-blue-400 ring-2 ring-blue-200" : "border-white/95 ring-1 ring-slate-200/75 hover:border-blue-200"
                }`}
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconCls}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className={`font-display text-xl font-bold leading-tight ${kpi.cls}`}>{kpi.value ?? 0}</div>
                  <div className="text-[11px] text-slate-600 font-medium truncate">{kpi.label}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter & Map Controls Bar */}
        <div className="glass-panel rounded-2xl border border-white/95 ring-1 ring-slate-200/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-landing-navy">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              {t("priority.dashboard.filters_title", "Filters & Map Layers")}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {[
                { label: t("priority.dashboard.layer_clusters", "Cluster Markers"), state: showClustering, set: setShowClustering },
                { label: t("priority.dashboard.layer_heatmap", "Heatmap"), state: showHeatmap, set: setShowHeatmap },
                { label: t("priority.dashboard.layer_sensitive", "OSM Sensitive Places"), state: showSensitive, set: setShowSensitive },
                { label: t("priority.dashboard.layer_rings", "100/250/500m Rings"), state: showProximityBands, set: setShowProximityBands },
              ].map((tgl) => (
                <button
                  key={tgl.label}
                  type="button"
                  onClick={() => tgl.set((v) => !v)}
                  className={`px-2.5 py-1 rounded-full border font-semibold transition-colors ${
                    tgl.state
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {tgl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            <select
              value={filters.level}
              onChange={(e) => applyFilter({ level: e.target.value })}
              className="bg-white/90 border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="">{t("priority.dashboard.all_levels", "All Risk Levels")}</option>
              <option value="HIGH">{t("priority.legend.high_range", "HIGH (70–100)")}</option>
              <option value="MEDIUM">{t("priority.legend.medium_range", "MEDIUM (35–69)")}</option>
              <option value="LOW">{t("priority.legend.low_range", "LOW (0–34)")}</option>
            </select>
            <select
              value={filters.category}
              onChange={(e) => applyFilter({ category: e.target.value })}
              className="bg-white/90 border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="">{t("priority.dashboard.all_categories", "All Categories")}</option>
              <option value="pothole">{t("priority.dashboard.cat_pothole", "Roads & Potholes")}</option>
              <option value="garbage">{t("priority.dashboard.cat_garbage", "Garbage Accumulation")}</option>
              <option value="water_supply">{t("priority.dashboard.cat_water", "Water Leakage")}</option>
              <option value="drainage">{t("priority.dashboard.cat_drainage", "Drainage")}</option>
            </select>
            <select
              value={filters.resolved_state}
              onChange={(e) => applyFilter({ resolved_state: e.target.value })}
              className="bg-white/90 border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="">{t("priority.dashboard.all_statuses", "All Statuses")}</option>
              <option value="unresolved">{t("priority.dashboard.unresolved_only", "Unresolved Only")}</option>
              <option value="resolved">{t("priority.dashboard.resolved_only", "Resolved / Closed Only")}</option>
            </select>
            <select
              value={filters.sort_by}
              onChange={(e) => applyFilter({ sort_by: e.target.value })}
              className="bg-white/90 border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="priority_desc">{t("priority.dashboard.sort_priority_desc", "Sort: Highest Priority")}</option>
              <option value="priority_asc">{t("priority.dashboard.sort_priority_asc", "Sort: Lowest Priority")}</option>
              <option value="longest_unresolved">{t("priority.dashboard.sort_duration", "Sort: Longest Unresolved")}</option>
              <option value="newest">{t("priority.dashboard.sort_newest", "Sort: Newest First")}</option>
              <option value="category">{t("priority.dashboard.sort_category", "Sort: Category")}</option>
              <option value="department">{t("priority.dashboard.sort_department", "Sort: Department")}</option>
            </select>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/90 border border-slate-200 cursor-pointer col-span-2 sm:col-span-1">
              <input
                type="checkbox"
                checked={filters.deduplicate_masters}
                onChange={(e) => applyFilter({ deduplicate_masters: e.target.checked })}
                className="rounded border-slate-300 text-blue-600"
              />
              <span className="font-medium text-slate-700">{t("priority.dashboard.one_marker_master", "1 Marker / Master")}</span>
            </label>
          </div>
        </div>

        {/* Map + Selected Complaint Inspector Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-2">
            <PriorityMap
              markers={markers}
              sensitiveLocations={sensitivePlaces}
              selectedComplaint={selected}
              onSelectComplaint={setSelected}
              showClustering={showClustering}
              showHeatmap={showHeatmap}
              showSensitive={showSensitive}
              showProximityBands={showProximityBands}
              height={470}
            />
            {summary.missing_gps_count > 0 && (
              <p className="text-[11px] text-amber-800 px-1">
                {t("priority.dashboard.missing_gps_note", { count: summary.missing_gps_count, defaultValue: "{{count}} complaint(s) omitted from the map due to missing GPS coordinates (never invented)." })}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 shadow-[0_12px_32px_rgba(15,42,92,0.06)] space-y-4">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-xs text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                        {selected.tracking_id}
                      </span>
                      <PriorityBadge level={selected.priority_level} score={selected.priority_score} size="sm" />
                    </div>
                    <h3 className="font-display text-base font-bold text-landing-navy capitalize">
                      {selected.category} · {selected.locality}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {selected.duplicate_report_count} report(s) · {selected.unique_reporting_citizens} unique citizen(s) ·{" "}
                      {selected.days_unresolved != null ? `${Number(selected.days_unresolved).toFixed(1)}d unresolved` : "—"}
                    </p>
                  </div>
                  <Link
                    to={`/officer/complaints/${encodeURIComponent(selected.tracking_id)}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] text-white text-xs font-display font-semibold shrink-0"
                  >
                    {t("priority.dashboard.open_btn", "Open")} <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {selected.override_applied && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-[11px] text-blue-900">
                    Officer Override active. Original AI score: <strong>{Math.round(selected.original_ai_score || 0)}/100 ({selected.original_ai_level})</strong>.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Road Type</div>
                    <div className="font-display font-bold text-landing-navy truncate">
                      {selected.road_classification?.road_class_label || "Unknown"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-slate-200/80 px-2.5 py-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Traffic</div>
                    <div className="font-display font-bold text-landing-navy capitalize truncate">
                      {selected.traffic_exposure?.data_mode
                        ? selected.traffic_exposure.data_mode.replace(/_/g, " ")
                        : "Unknown"}
                      {selected.traffic_exposure?.measured_vehicles_per_hour != null
                        ? ` (${Math.round(selected.traffic_exposure.measured_vehicles_per_hour)}/hr)`
                        : ""}
                    </div>
                  </div>
                </div>

                {selected.assessment_confidence_band && (
                  <div className="text-[11px] text-slate-600 flex items-center justify-between gap-2 px-1">
                    <span>
                      Assessment confidence: <strong className="capitalize text-landing-navy">{selected.assessment_confidence_band}</strong>
                      {selected.assessment_confidence != null ? ` (${Math.round(selected.assessment_confidence * 100)}%)` : ""}
                    </span>
                    {selected.provisional && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">
                        Provisional
                      </span>
                    )}
                  </div>
                )}

                <PriorityBreakdown
                  factors={selected.factors}
                  contributions={selected.contributions}
                  evidence={selected.evidence}
                  missingFactors={selected.missing_factors || []}
                />

                <div className="pt-3 border-t border-slate-200/70 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-landing-navy">
                    <MapPin className="w-3.5 h-3.5 text-violet-600" />
                    {t("priority.card.nearby_title", { count: sensitivePlaces.length, defaultValue: "Nearby Sensitive Locations ({{count}})" })}
                  </div>
                  <NearbySensitiveLocations items={sensitivePlaces} compact />
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">
                {t("priority.dashboard.select_prompt", "Select a complaint from the map or queue below to inspect its 6-factor breakdown & nearby OSM locations.")}
              </div>
            )}
          </div>
        </div>

        {/* Prioritized Queue Table */}
        <div className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_32px_rgba(15,42,92,0.06)] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 bg-white/55 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-landing-navy">
              {t("priority.dashboard.queue_title", { count: items.length, defaultValue: "Prioritized Grievance Queue ({{count}})" })}
            </h2>
            <span className="text-[11px] text-slate-500">{t("priority.dashboard.queue_hint", "Click any row to locate on the Leaflet map")}</span>
          </div>
          {items.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {loading ? t("priority.dashboard.loading_queue", "Loading priority queue...") : t("priority.dashboard.empty_queue", "No complaints match the active filters.")}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/70 text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_id", "Complaint ID")}</th>
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_priority", "Priority")}</th>
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_category", "Category")}</th>
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_location", "Location")}</th>
                    <th className="px-4 py-3 text-center">{t("priority.dashboard.col_reports", "Reports / Citizens")}</th>
                    <th className="px-4 py-3 text-center">{t("priority.dashboard.col_duration", "Duration")}</th>
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_dept", "Dept")}</th>
                    <th className="px-4 py-3 text-left">{t("priority.dashboard.col_status", "Status")}</th>
                    <th className="px-4 py-3 text-right">{t("priority.dashboard.col_action", "Action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 bg-white/60">
                  {items.map((row) => {
                    const isSel = selected?.tracking_id === row.tracking_id;
                    return (
                      <tr
                        key={row.tracking_id}
                        onClick={() => setSelected(row)}
                        className={`cursor-pointer transition-colors ${
                          isSel ? "bg-blue-50/75" : "hover:bg-blue-50/40"
                        }`}
                      >
                        <td className="px-4 py-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                          {row.tracking_id}
                          {row.master_complaint_id && (
                            <div className="text-[10px] font-normal text-slate-400">{row.master_complaint_id}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <PriorityBadge level={row.priority_level} score={row.priority_score} size="sm" />
                          {row.override_applied && <span className="ml-1 text-[9px] font-bold text-blue-700">OVR</span>}
                        </td>
                        <td className="px-4 py-3 capitalize font-medium text-slate-800">{row.category}</td>
                        <td className="px-4 py-3 text-slate-600">{row.locality}</td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {row.duplicate_report_count} / <Users className="w-3 h-3 text-emerald-600" /> {row.unique_reporting_citizens}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {row.days_unresolved != null ? `${Number(row.days_unresolved).toFixed(1)}d` : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-semibold">{row.department_code}</td>
                        <td className="px-4 py-3 capitalize text-slate-600">{String(row.status || "").replace(/_/g, " ")}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/officer/complaints/${encodeURIComponent(row.tracking_id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] text-white font-semibold"
                          >
                            {t("priority.dashboard.view_btn", "View")} <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
