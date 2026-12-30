import React, { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  RefreshCw,
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { AdminNav } from "../components/AdminNav";
import { adminApi } from "../../../api/adminApi";
import { Button } from "../../../components/ui/Button";

export function AdminComplaintsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters
  const unassignedOnly = searchParams.get("unassigned_only") === "true";
  const [deptFilter, setDeptFilter] = useState(searchParams.get("department") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [page, setPage] = useState(1);

  // Reassignment Modal state
  const [reassignComplaint, setReassignComplaint] = useState(null);
  const [targetDeptCode, setTargetDeptCode] = useState("ROADS");
  const [reassignNote, setReassignNote] = useState("");
  const [reassigning, setReassigning] = useState(false);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        page_size: 20,
        unassigned_only: unassignedOnly,
      };
      if (deptFilter && !unassignedOnly) params.department_code = deptFilter;
      if (statusFilter) params.status = statusFilter;
      if (searchQuery.trim()) params.q = searchQuery.trim();

      const [complaintsRes, deptsRes] = await Promise.all([
        adminApi.listComplaints(params),
        adminApi.listDepartments(),
      ]);

      setComplaints(complaintsRes.items || []);
      setTotal(complaintsRes.total || 0);
      setDepartments(Array.isArray(deptsRes) ? deptsRes : (deptsRes.items || []));
    } catch (err) {
      console.error("Failed to load admin complaints:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load complaints");
    } finally {
      setLoading(false);
    }
  }, [page, unassignedOnly, deptFilter, statusFilter, searchQuery]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleTabChange = (isUnassigned) => {
    const nextParams = new URLSearchParams(searchParams);
    if (isUnassigned) {
      nextParams.set("unassigned_only", "true");
      setDeptFilter("");
    } else {
      nextParams.delete("unassigned_only");
    }
    setSearchParams(nextParams);
    setPage(1);
  };

  const handleOpenReassign = (c) => {
    setReassignComplaint(c);
    setTargetDeptCode(c.department_code === "ROADS" ? "SANITATION" : "ROADS");
    setReassignNote("");
  };

  const handleSubmitReassign = async (e) => {
    e.preventDefault();
    if (!reassignComplaint || !targetDeptCode || !reassignNote.trim()) return;
    setReassigning(true);
    setError(null);
    try {
      await adminApi.reassignComplaint(reassignComplaint.tracking_id, {
        new_department_code: targetDeptCode,
        note: reassignNote.trim(),
      });
      setSuccessMsg(
        `Complaint '${reassignComplaint.tracking_id}' reassigned to ${targetDeptCode} successfully.`
      );
      setReassignComplaint(null);
      fetchComplaints();
    } catch (err) {
      console.error("Reassign error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to reassign complaint");
    } finally {
      setReassigning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6 flex-1 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {unassignedOnly
                ? t("admin.complaints.unassigned_title", "Unassigned Grievance Triage Queue")
                : t("admin.complaints.all_title", "City-wide Grievance Inventory")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {unassignedOnly
                ? t("admin.complaints.unassigned_desc", "Complaints that arrived in the fallback bucket and require manual department routing.")
                : t("admin.complaints.all_desc", "Cross-departmental overview of all civic complaints filed across Mysuru.")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchComplaints}
            disabled={loading}
            className="self-start sm:self-auto text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            {t("common.refresh", "Refresh")}
          </Button>
        </div>

        {/* Tab Toggle */}
        <div className="flex space-x-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleTabChange(false)}
            className={`py-2 px-4 text-xs font-bold border-b-2 transition-colors ${
              !unassignedOnly
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            All Departments
          </button>
          <button
            type="button"
            onClick={() => handleTabChange(true)}
            className={`py-2 px-4 text-xs font-bold border-b-2 transition-colors flex items-center space-x-1.5 ${
              unassignedOnly
                ? "border-amber-600 text-amber-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Unassigned Queue</span>
            {unassignedOnly && total > 0 && (
              <span className="bg-amber-100 text-amber-900 text-[10px] px-1.5 py-0.2 rounded-full">
                {total}
              </span>
            )}
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between text-xs">
          <div className="flex flex-wrap gap-2.5 items-center flex-1">
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tracking ID..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {!unassignedOnly && (
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
              <option value="forwarded">Forwarded</option>
            </select>
          </div>

          <span className="text-slate-400 font-semibold text-[11px]">
            {total} complaints found
          </span>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-emerald-600 hover:text-emerald-900 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* Complaints Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Tracking ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {complaints.map((c) => (
                  <tr key={c.tracking_id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {c.tracking_id}
                    </td>
                    <td className="py-3 px-4 capitalize font-semibold text-slate-800">
                      {t(`categories.${c.category}`, c.category)}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        c.department_code === "ADMIN_UNASSIGNED"
                          ? "bg-amber-100 text-amber-900 border border-amber-300"
                          : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}>
                        {c.department_code}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[150px]">{c.locality || c.pincode}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize font-bold text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {t(`status.${c.status}`, c.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`capitalize text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        c.severity === "high"
                          ? "bg-rose-100 text-rose-800"
                          : c.severity === "medium"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {c.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenReassign(c)}
                        className="text-[11px] h-7"
                      >
                        <ArrowRightLeft className="w-3 h-3 mr-1 text-blue-600" />
                        Reassign
                      </Button>
                    </td>
                  </tr>
                ))}
                {complaints.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                      {loading ? t("common.loading", "Loading complaints...") : "No complaints found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Reassign Complaint */}
        {reassignComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Reassign Complaint: {reassignComplaint.tracking_id}
              </h3>
              <p className="text-xs text-slate-500">
                Current Department: <strong className="text-slate-800">{reassignComplaint.department_code}</strong>
              </p>
              <form onSubmit={handleSubmitReassign} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Target Department <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={targetDeptCode}
                    onChange={(e) => setTargetDeptCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {departments
                      .filter((d) => d.code !== reassignComplaint.department_code)
                      .map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reassignment Justification Note <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    value={reassignNote}
                    onChange={(e) => setReassignNote(e.target.value)}
                    placeholder="Provide reason for transfer to the target department..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReassignComplaint(null)}
                  >
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={reassigning}
                  >
                    {reassigning ? t("common.loading", "Transferring...") : "Confirm Transfer"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
