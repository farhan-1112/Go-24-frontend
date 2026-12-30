import React, { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Edit2,
  Mail,
  Tag,
} from "lucide-react";
import { AdminNav } from "../components/AdminNav";
import { adminApi } from "../../../api/adminApi";
import { Button } from "../../../components/ui/Button";

export function AdminDepartmentsPage() {
  const { t } = useTranslation();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Edit Department modal
  const [editingDept, setEditingDept] = useState(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listDepartments();
      setDepartments(Array.isArray(data) ? data : (data.items || []));
    } catch (err) {
      console.error("Failed to load departments:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load departments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleEditOpen = (dept) => {
    setEditingDept(dept);
    setEditName(dept.name);
    setEditEmail(dept.email);
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    if (!editingDept) return;
    setSaving(true);
    setError(null);
    try {
      await adminApi.updateDepartment(editingDept.code, {
        name: editName.trim(),
        email: editEmail.trim(),
      });
      setEditingDept(null);
      setSuccessMsg(t("admin.departments.saved_success", "Department configuration updated."));
      fetchDepartments();
    } catch (err) {
      console.error("Save department error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to update department");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (dept) => {
    if (dept.code === "ADMIN_UNASSIGNED") return;
    setError(null);
    try {
      await adminApi.updateDepartment(dept.code, {
        active: !dept.active,
      });
      setSuccessMsg(`Department '${dept.code}' active status toggled.`);
      fetchDepartments();
    } catch (err) {
      console.error("Toggle department active error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to update department status");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {t("admin.departments.title", "Municipal Departments Configuration")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t("admin.departments.subtitle", "Manage department routing rules, notification dispatch emails, and operational status.")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchDepartments}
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

        {/* Departments Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const isFallback = dept.code === "ADMIN_UNASSIGNED";
            return (
              <div
                key={dept.code}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200">
                      {dept.code}
                    </span>
                    <button
                      type="button"
                      disabled={isFallback}
                      onClick={() => handleToggleActive(dept)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-colors ${
                        dept.active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                      } ${isFallback ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                    >
                      {dept.active ? "Active" : "Inactive"}
                    </button>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center space-x-1.5 mt-1 font-mono">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{dept.email}</span>
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Handled Categories
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(dept.categories || []).map((cat) => (
                        <span
                          key={cat}
                          className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md flex items-center space-x-1"
                        >
                          <Tag className="w-3 h-3 text-slate-400" />
                          <span>{cat}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    Service Area: {dept.service_area || "Mysuru"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditOpen(dept)}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    <Edit2 className="w-3.5 h-3.5 mr-1" />
                    Edit
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal: Edit Department */}
        {editingDept && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Edit Department: {editingDept.code}
              </h3>
              <form onSubmit={handleSaveDepartment} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Department Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Dispatch Notification Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingDept(null)}
                  >
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={saving}
                  >
                    {saving ? t("common.loading", "Saving...") : "Save Changes"}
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
