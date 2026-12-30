import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Layers,
  RefreshCw,
  GitMerge,
  Gauge,
  Inbox,
  LayoutGrid,
  List,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";
import { officerApi } from "../../../api/officerApi";
import { OfficerFilterBar } from "../components/OfficerFilterBar";
import { OfficerComplaintCard } from "../components/OfficerComplaintCard";
import { Badge } from "../../../components/ui/Badge";
import { Spinner } from "../../../components/ui/Spinner";
import { Button } from "../../../components/ui/Button";
import { formatIstDate, parseUtcDate } from "../../../utils/dateTime";

export function OfficerDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState("grid");

  const [filters, setFilters] = useState({
    page: 1,
    page_size: 20,
    status: "",
    severity: "",
    category_mismatch: "",
    trust_band: "",
    pincode: "",
    from_date: "",
    to_date: "",
    q: "",
    sort_by: "newest",
  });

  const { data, isLoading, isError, error, refetch, isFetching, isPlaceholderData } = useQuery({
    queryKey: ["officerComplaints", filters],
    queryFn: () => officerApi.listComplaints(filters),
    placeholderData: keepPreviousData,
    refetchInterval: 20000, // 20s live polling
    refetchIntervalInBackground: false, // Pauses when tab is hidden
    staleTime: 10000,
  });

  const handleFilterChange = useCallback((newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      page: 1,
      page_size: 20,
      status: "",
      severity: "",
      category_mismatch: "",
      trust_band: "",
      pincode: "",
      from_date: "",
      to_date: "",
      q: "",
      sort_by: "newest",
    });
  }, []);

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const complaints = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / (filters.page_size || 20)) || 1;

  // Compute counters from current data
  const submittedCount = complaints.filter((c) => c.status === "submitted").length;
  const inProgressCount = complaints.filter((c) => c.status === "in_progress").length;
  const resolvedCount = complaints.filter((c) => c.status === "resolved").length;
  const overdueCount = complaints.filter((c) => {
    if (c.status === "resolved" || c.status === "rejected" || c.status === "closed") return false;
    const created = parseUtcDate(c.created_at);
    if (!created) return false;
    const diff = (new Date() - created) / (1000 * 60 * 60 * 24);
    return diff >= 7;
  }).length;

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

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Navy-to-Royal-Blue Hero Console Banner */}
        <section className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] px-5 py-5 sm:px-7 sm:py-6 shadow-[0_14px_34px_rgba(11,43,102,0.16)] border border-white/15">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/12 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/90">
                    {user?.department || user?.department_id || "Department"} Division
                  </span>
                  {isFetching && (
                    <span className="inline-flex items-center text-[11px] text-blue-100 bg-white/12 border border-white/20 px-2.5 py-0.5 rounded-full">
                      <Spinner size="sm" className="w-3 h-3 mr-1.5 text-white" />
                      Syncing...
                    </span>
                  )}
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                  {t("officer.dashboard.title", "Department Grievance Console")}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5 truncate">
                  {t("officer.dashboard.subtitle", "Logged in as {{name}}", {
                    name: user?.name || user?.full_name || "Officer",
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/officer/priority"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-display font-semibold text-white transition-colors"
              >
                <Gauge className="w-4 h-4 text-amber-300" />
                <span>{t("officer.dashboard.priority_map", "Priority Map")}</span>
              </Link>
              <Link
                to="/admin/clusters"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-display font-semibold text-white transition-colors"
              >
                <GitMerge className="w-4 h-4 text-emerald-300" />
                <span>{t("officer.dashboard.duplicate_detection", "Duplicate Detection")}</span>
              </Link>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-blue-50 border border-white text-xs sm:text-sm font-display font-bold text-landing-navy shadow-sm transition-colors"
              >
                <RefreshCw
                  className={`w-4 h-4 text-blue-700 ${isFetching ? "animate-spin" : ""}`}
                />
                <span>{t("officer.dashboard.refresh", "Refresh Queue")}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 5 Clean Equal-Height KPI Summary Cards */}
        <section aria-label="Queue summary metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            {
              key: "total",
              label: t("officer.metrics.total", "Total Queue"),
              value: total,
              icon: Layers,
              iconCls: "bg-blue-50 text-blue-700 border-blue-100",
              valueCls: "text-landing-navy",
            },
            {
              key: "new",
              label: t("officer.metrics.new", "New / Unreviewed"),
              value: submittedCount,
              icon: Inbox,
              iconCls: "bg-slate-100 text-slate-700 border-slate-200",
              valueCls: "text-landing-navy",
            },
            {
              key: "in_progress",
              label: t("officer.metrics.in_progress", "In Progress"),
              value: inProgressCount,
              icon: Clock,
              iconCls: "bg-amber-50 text-amber-700 border-amber-200",
              valueCls: "text-landing-navy",
            },
            {
              key: "resolved",
              label: t("officer.metrics.resolved", "Resolved"),
              value: resolvedCount,
              icon: CheckCircle2,
              iconCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
              valueCls: "text-emerald-700",
            },
            {
              key: "overdue",
              label: t("officer.metrics.overdue", "Overdue (>7d)"),
              value: overdueCount,
              icon: AlertTriangle,
              iconCls: "bg-rose-50 text-rose-700 border-rose-200",
              valueCls: overdueCount > 0 ? "text-rose-700" : "text-landing-navy",
              spanCls: "col-span-2 sm:col-span-1",
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.key}
                className={`glass-panel h-full rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-[0_4px_16px_rgba(15,42,92,0.04)] flex items-center gap-3.5 ${kpi.spanCls || ""}`}
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconCls}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className={`font-display text-2xl font-bold leading-none tabular-nums ${kpi.valueCls}`}>
                    {kpi.value}
                  </div>
                  <div className="text-xs text-slate-600 font-medium mt-1 truncate">
                    {kpi.label}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Frosted Filter Bar */}
        <OfficerFilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
        />

        {/* Loading & Error States */}
        {isLoading && (
          <div className="glass-panel p-12 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 text-center shadow-xs">
            <Spinner size="lg" className="mx-auto mb-3 text-blue-600" />
            <p className="text-sm text-slate-600">
              {t("officer.dashboard.loading", "Loading department complaints...")}
            </p>
          </div>
        )}

        {isError && (
          <div className="glass-panel bg-rose-50/85 border border-rose-200 p-6 rounded-3xl text-center text-rose-800 shadow-xs">
            <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
            <h3 className="font-bold text-sm mb-1">
              {t("officer.dashboard.error_title", "Failed to load complaints")}
            </h3>
            <p className="text-xs text-rose-600 mb-4">{error?.message || "Internal server error"}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t("common.retry", "Try Again")}
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && complaints.length === 0 && (
          <div className="glass-panel p-12 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 text-center shadow-xs">
            <Layers className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display font-bold text-landing-navy mb-1">
              {t("officer.dashboard.no_complaints", "No grievances found matching criteria")}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {t(
                "officer.dashboard.adjust_filters",
                "Try clearing some filters or searching with a different term."
              )}
            </p>
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              {t("officer.filters.reset", "Reset Filters")}
            </Button>
          </div>
        )}

        {/* Complaint Management Queue: Header + Grid/Table Toggle */}
        {!isLoading && !isError && complaints.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-landing-navy leading-tight">
                  {t("officer.dashboard.queue_heading", "Grievance Queue")}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {complaints.length} of {total} complaint{total === 1 ? "" : "s"} · Page {filters.page} of {totalPages}
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-white/90 border border-slate-200/80 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-semibold transition-colors ${
                    viewMode === "grid"
                      ? "bg-[#0F2A5C] text-white shadow-2xs"
                      : "text-slate-600 hover:text-landing-navy"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-pressed={viewMode === "table"}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-semibold transition-colors ${
                    viewMode === "table"
                      ? "bg-[#0F2A5C] text-white shadow-2xs"
                      : "text-slate-600 hover:text-landing-navy"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Table</span>
                </button>
              </div>
            </div>

            {viewMode === "grid" ? (
              <div
                className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch transition-opacity duration-150 ${
                  isPlaceholderData ? "opacity-65" : "opacity-100"
                }`}
              >
                {complaints.map((item) => (
                  <OfficerComplaintCard key={item.tracking_id} complaint={item} />
                ))}
              </div>
            ) : (
              <div
                className={`glass-panel rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_6px_22px_rgba(15,42,92,0.04)] overflow-hidden transition-opacity duration-150 ${
                  isPlaceholderData ? "opacity-65" : "opacity-100"
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Tracking ID</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Severity</th>
                        <th className="py-3 px-4">Evidence Trust</th>
                        <th className="py-3 px-4">Filed (IST)</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {complaints.map((item) => (
                        <tr key={item.tracking_id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                            {item.tracking_id}
                          </td>
                          <td className="py-3 px-4 font-semibold text-landing-navy capitalize whitespace-nowrap">
                            {t(`categories.${item.category}`, item.category)}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-[200px]">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{item.locality || "Mysuru"}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge variant={item.status}>
                              {t(`status.${item.status}`, item.status)}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                item.severity === "high"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : item.severity === "medium"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : item.severity === "low"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {t(`officer.severity.${item.severity || "pending"}`, item.severity || "pending")}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge variant={item.trust_band || "medium"} size="sm">
                              {t(`officer.trust.${item.trust_band || "medium"}`, item.trust_band || "Medium")}
                              {item.trust_score !== null ? ` (${item.trust_score}%)` : ""}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                            {formatIstDate(item.created_at)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <Link
                              to={`/officer/complaints/${item.tracking_id}`}
                              className="inline-flex items-center gap-1 font-display font-bold text-blue-700 hover:text-landing-navy"
                            >
                              Review <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="glass-panel flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 rounded-2xl border border-slate-200/80 bg-white/90 shadow-xs">
                <div className="text-xs font-medium text-slate-600">
                  {t(
                    "officer.pagination.showing",
                    "Showing page {{page}} of {{totalPages}} ({{total}} total)",
                    {
                      page: filters.page,
                      totalPages,
                      total,
                    }
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={filters.page <= 1}
                    onClick={() => handlePageChange(filters.page - 1)}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-display font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 transition-colors"
                  >
                    {t("common.previous", "Previous")}
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-display font-bold transition-colors ${
                        pageNum === filters.page
                          ? "bg-[#0F2A5C] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={filters.page >= totalPages}
                    onClick={() => handlePageChange(filters.page + 1)}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-display font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 transition-colors"
                  >
                    {t("common.next", "Next")}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
