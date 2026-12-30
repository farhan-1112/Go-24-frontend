import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageContainer } from "../../components/layout/PageContainer";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../hooks/useAuth";

export function OfficerDashboardPage() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const departmentColors = {
    ROADS: "bg-blue-100 text-blue-900 border-blue-200",
    SANITATION: "bg-amber-100 text-amber-900 border-amber-200",
    ADMIN_UNASSIGNED: "bg-purple-100 text-purple-900 border-purple-200",
  };

  const deptClass =
    departmentColors[user?.department] ||
    "bg-slate-100 text-slate-800 border-slate-200";

  return (
    <PageContainer maxWidth="max-w-3xl">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white p-6 rounded-xl border-t-4 border-t-amber-600 border-x border-b border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
                🛡️ {user?.role || "Officer"}
              </span>
              {user?.department && (
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-bold uppercase ${deptClass}`}
                >
                  Dept: {user.department}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              {t("dashboard.welcome", { name: user?.full_name || "Officer" })}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Mysuru City Corporation Municipal Authority • {user?.email}
            </p>
          </div>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            {t("dashboard.logout_btn")}
          </Button>
        </div>

        {/* Phase 2 Feature Placeholder */}
        <div className="bg-amber-50/60 border border-amber-200 p-8 rounded-xl text-center space-y-3">
          <div className="text-3xl">📋</div>
          <h2 className="text-lg font-bold text-slate-900">
            Municipal Complaint Triage Dispatch (Phase 2)
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            Live grievance assignment queue, SLA countdown monitors, and photo resolution upload workflows for your department will become active in Phase 2.
          </p>
        </div>

        {/* Department Info */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-800 text-base">Municipal Credential Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Officer Name</span>
              <span className="font-semibold text-slate-800">{user?.full_name}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Official Email</span>
              <span className="font-semibold text-slate-800">{user?.email}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Assigned Department</span>
              <span className="font-semibold text-slate-800">{user?.department || "N/A"}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Jurisdiction</span>
              <span className="font-semibold text-slate-800">Mysuru City Corporation</span>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

