import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  FileText,
  AlertCircle,
  Users,
  Clock,
  CheckCircle2,
  Building2,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { AdminNav } from "../components/AdminNav";
import { adminApi } from "../../../api/adminApi";
import { Button } from "../../../components/ui/Button";

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load admin stats:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load operational stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {t("admin.dashboard.title", "MCC Operations Command Center")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t("admin.dashboard.subtitle", "City-wide municipal grievance routing, SLA turnaround, and officer fleet metrics.")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
            className="self-start sm:self-auto text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            {t("common.refresh", "Refresh")}
          </Button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Primary Metric Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t("admin.stats.total_complaints", "Total Grievances")}
              </p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {stats?.total_complaints ?? (loading ? "..." : 0)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                {t("admin.stats.unassigned_queue", "Unassigned Queue")}
              </p>
              <h3 className="text-2xl font-black text-amber-900 mt-1">
                {stats?.unassigned_complaints ?? (loading ? "..." : 0)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t("admin.stats.active_officers", "Active Officers")}
              </p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {stats?.active_officers ?? (loading ? "..." : 0)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t("admin.stats.avg_resolution", "Avg Resolution")}
              </p>
              <h3 className="text-2xl font-black text-emerald-800 mt-1">
                {stats?.avg_resolution_hours ? `${stats.avg_resolution_hours}h` : "N/A"}
              </h3>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Breakdown Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>{t("admin.dashboard.status_breakdown", "Status Distribution")}</span>
            </h3>
            <div className="space-y-2.5">
              {Object.entries(stats?.status_counts || {}).map(([st, cnt]) => (
                <div key={st} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                  <span className="font-semibold text-slate-700 capitalize">
                    {t(`status.${st}`, st.replace("_", " "))}
                  </span>
                  <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {cnt}
                  </span>
                </div>
              ))}
              {(!stats?.status_counts || Object.keys(stats.status_counts).length === 0) && (
                <p className="text-xs text-slate-400 italic py-2">
                  {loading ? t("common.loading", "Loading...") : t("admin.dashboard.no_data", "No complaints recorded yet")}
                </p>
              )}
            </div>
          </div>

          {/* Department Workload */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-purple-600" />
              <span>{t("admin.dashboard.dept_workload", "Department Grievance Workload")}</span>
            </h3>
            <div className="space-y-2.5">
              {Object.entries(stats?.department_counts || {}).map(([dept, cnt]) => (
                <div key={dept} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                  <span className="font-semibold text-slate-700">
                    {dept}
                  </span>
                  <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {cnt}
                  </span>
                </div>
              ))}
              {(!stats?.department_counts || Object.keys(stats.department_counts).length === 0) && (
                <p className="text-xs text-slate-400 italic py-2">
                  {loading ? t("common.loading", "Loading...") : t("admin.dashboard.no_data", "No department records yet")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Links & Shortcuts */}
        <div className="bg-linear-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-base font-black">
              {t("admin.dashboard.unassigned_banner_title", "Review Unassigned Complaints")}
            </h4>
            <p className="text-xs text-blue-200">
              {t("admin.dashboard.unassigned_banner_desc", "Inspect complaints in the fallback bucket and route them directly to department field teams.")}
            </p>
          </div>
          <Link
            to="/admin/complaints?unassigned_only=true"
            className="inline-flex items-center px-4 py-2 bg-white text-blue-900 font-bold text-xs rounded-xl shadow-xs hover:bg-blue-50 transition-colors whitespace-nowrap"
          >
            <span>{t("admin.dashboard.view_unassigned", "Open Unassigned Queue")}</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
