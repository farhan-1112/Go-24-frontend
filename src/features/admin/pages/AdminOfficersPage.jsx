import React, { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { AdminNav } from "../components/AdminNav";
import { adminApi } from "../../../api/adminApi";
import { Button } from "../../../components/ui/Button";

export function AdminOfficersPage() {
  const { t } = useTranslation();
  const [officers, setOfficers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Create Officer Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createDept, setCreateDept] = useState("ROADS");
  const [creating, setCreating] = useState(false);

  // Status toggle confirmation modal
  const [confirmOfficer, setConfirmOfficer] = useState(null);
  const [targetStatus, setTargetStatus] = useState("disabled");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Change department state
  const [editingDeptOfficer, setEditingDeptOfficer] = useState(null);
  const [newDeptCode, setNewDeptCode] = useState("");
  const [updatingDept, setUpdatingDept] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [officersRes, deptsRes] = await Promise.all([
        adminApi.listOfficers({ page_size: 100 }),
        adminApi.listDepartments(),
      ]);
      setOfficers(officersRes.items || []);
      setDepartments(Array.isArray(deptsRes) ? deptsRes : (deptsRes.items || []));
    } catch (err) {
      console.error("Failed to load officers:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load officers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await adminApi.createOfficer({
        name: createName.trim(),
        email: createEmail.trim(),
        password: createPassword,
        department_id: createDept,
      });
      setShowCreateModal(false);
      setCreateName("");
      setCreateEmail("");
      setCreatePassword("");
      setSuccessMsg(t("admin.officers.created_success", "Officer account created successfully."));
      fetchData();
    } catch (err) {
      console.error("Create officer error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to create officer");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!confirmOfficer) return;
    setUpdatingStatus(true);
    setError(null);
    try {
      await adminApi.updateOfficerStatus(confirmOfficer.id, targetStatus);
      setConfirmOfficer(null);
      setSuccessMsg(
        t("admin.officers.status_updated", "Officer status updated successfully.")
      );
      fetchData();
    } catch (err) {
      console.error("Toggle status error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to update officer status");
      setConfirmOfficer(null);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleChangeDepartment = async (e) => {
    e.preventDefault();
    if (!editingDeptOfficer || !newDeptCode) return;
    setUpdatingDept(true);
    setError(null);
    try {
      await adminApi.updateOfficerDepartment(editingDeptOfficer.id, newDeptCode);
      setEditingDeptOfficer(null);
      setSuccessMsg(t("admin.officers.dept_updated", "Officer department assignment updated."));
      fetchData();
    } catch (err) {
      console.error("Change department error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to change department");
    } finally {
      setUpdatingDept(false);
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
              {t("admin.officers.title", "Municipal Officers Directory")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t("admin.officers.subtitle", "Provision departmental staff accounts, manage access status, and reassign wards.")}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              {t("common.refresh", "Refresh")}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setShowCreateModal(true)}
              className="text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              {t("admin.officers.add_officer", "Add Officer")}
            </Button>
          </div>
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

        {/* Officers Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Officer Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {officers.map((off) => {
                  const isActive = off.status === "active";
                  return (
                    <tr key={off.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {off.name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                        {off.email}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {off.department_id || "GLOBAL"}
                        </span>
                      </td>
                      <td className="py-3 px-4 capitalize font-medium text-slate-700">
                        {off.role}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeptOfficer(off);
                            setNewDeptCode(off.department_id || "ROADS");
                          }}
                          className="text-slate-600 hover:text-blue-600 font-semibold text-[11px] hover:underline"
                        >
                          Change Dept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmOfficer(off);
                            setTargetStatus(isActive ? "disabled" : "active");
                          }}
                          className={`font-semibold text-[11px] hover:underline ${
                            isActive
                              ? "text-rose-600 hover:text-rose-800"
                              : "text-emerald-600 hover:text-emerald-800"
                          }`}
                        >
                          {isActive ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {officers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                      {loading ? t("common.loading", "Loading officers...") : t("admin.officers.empty", "No officer accounts found.")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Create Officer */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                {t("admin.officers.modal_create_title", "Create Officer Account")}
              </h3>
              <form onSubmit={handleCreateOfficer} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Officer Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Official Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="e.g. ramesh.roads@mysuru.gov.in"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Initial Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="Must meet complexity rules"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Assigned Department <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={createDept}
                    onChange={(e) => setCreateDept(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCreateModal(false)}
                  >
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={creating}
                  >
                    {creating ? t("common.loading", "Saving...") : t("admin.officers.create_btn", "Create Officer")}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Status Confirmation */}
        {confirmOfficer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center space-x-3 text-amber-700">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  {targetStatus === "disabled" ? "Disable Officer?" : "Enable Officer?"}
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                {targetStatus === "disabled"
                  ? `Are you sure you want to disable ${confirmOfficer.name} (${confirmOfficer.email})? All active sessions and refresh tokens will be revoked immediately.`
                  : `Are you sure you want to restore access for ${confirmOfficer.name}?`}
              </p>
              <div className="flex justify-end space-x-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmOfficer(null)}
                >
                  {t("common.cancel", "Cancel")}
                </Button>
                <Button
                  type="button"
                  variant={targetStatus === "disabled" ? "danger" : "primary"}
                  size="sm"
                  disabled={updatingStatus}
                  onClick={handleToggleStatus}
                >
                  {updatingStatus ? t("common.loading", "Updating...") : "Confirm"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Change Department */}
        {editingDeptOfficer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Change Department: {editingDeptOfficer.name}
              </h3>
              <form onSubmit={handleChangeDepartment} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    New Department Assignment
                  </label>
                  <select
                    value={newDeptCode}
                    onChange={(e) => setNewDeptCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingDeptOfficer(null)}
                  >
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={updatingDept}
                  >
                    {updatingDept ? t("common.loading", "Saving...") : "Save"}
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
