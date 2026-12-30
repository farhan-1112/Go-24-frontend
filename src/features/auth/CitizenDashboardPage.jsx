import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageContainer } from "../../components/layout/PageContainer";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../hooks/useAuth";

export function CitizenDashboardPage() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <PageContainer maxWidth="max-w-3xl">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-blue-100 text-civic-primary text-xs font-semibold mb-2">
              <span>👤</span>
              <span className="capitalize">{user?.role || "Citizen"}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t("dashboard.welcome", { name: user?.full_name || "Citizen" })}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {user?.email} • Mysuru ({user?.pincode || "570001"})
            </p>
          </div>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            {t("dashboard.logout_btn")}
          </Button>
        </div>

        {/* Phase 2 Feature Placeholder */}
        <div className="bg-gradient-to-br from-blue-50 to-amber-50 p-8 rounded-xl border border-slate-200 text-center space-y-3">
          <div className="text-3xl">🏗️</div>
          <h2 className="text-lg font-bold text-slate-900">
            {t("dashboard.phase_placeholder_title")}
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            {t("dashboard.phase_placeholder_desc")}
          </p>
        </div>

        {/* Account Summary Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-800 text-base">Account Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Registered Name</span>
              <span className="font-semibold text-slate-800">{user?.full_name}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Email</span>
              <span className="font-semibold text-slate-800">{user?.email}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Jurisdiction Pincode</span>
              <span className="font-semibold text-slate-800">{user?.pincode}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-500 block text-xs">Preferred Language</span>
              <span className="font-semibold text-slate-800 uppercase">
                {user?.language || "en"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

