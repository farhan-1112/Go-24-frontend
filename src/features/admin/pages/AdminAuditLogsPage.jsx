import React, { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { AdminNav } from "../components/AdminNav";
import { adminApi } from "../../../api/adminApi";
import { Button } from "../../../components/ui/Button";
import { formatIstDateTime } from "../../../utils/dateTime";

export function AdminAuditLogsPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page] = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listAuditLogs({ page, page_size: 50 });
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to load audit logs:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load audit trail");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {t("admin.audit.title", "Security & Administrative Audit Trail")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t("admin.audit.subtitle", "Immutable cryptographic access log recording staff operations, complaint reassignment, and authentication actions.")} ({total} events logged)
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchLogs}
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

        {/* Audit Log Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target Type</th>
                  <th className="py-3 px-4">Target ID</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-mono">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                      {formatIstDateTime(log.created_at)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{log.actor_email || log.actor_id}</div>
                      <span className="text-[10px] text-slate-400 capitalize">({log.actor_role})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 capitalize">
                      {log.target_type}
                    </td>
                    <td className="py-3 px-4 text-blue-700 font-bold">
                      {log.target_id || "N/A"}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[250px] truncate text-[11px]">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                      {loading ? t("common.loading", "Loading audit events...") : "No audit records found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
