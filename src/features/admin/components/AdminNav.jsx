import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, Users, Building2, FolderKanban, ShieldAlert, Sparkles, GitMerge } from "lucide-react";

export function AdminNav() {
  const { t } = useTranslation();
  const location = useLocation();

  const navItems = [
    {
      to: "/admin/dashboard",
      label: t("admin.nav.dashboard", "Operations Dashboard"),
      icon: LayoutDashboard,
    },
    {
      to: "/admin/officers",
      label: t("admin.nav.officers", "Municipal Officers"),
      icon: Users,
    },
    {
      to: "/admin/departments",
      label: t("admin.nav.departments", "Departments"),
      icon: Building2,
    },
    {
      to: "/admin/complaints",
      label: t("admin.nav.complaints", "All Complaints & Unassigned"),
      icon: FolderKanban,
    },
    {
      to: "/admin/audit",
      label: t("admin.nav.audit", "Security Audit Logs"),
      icon: ShieldAlert,
    },
    {
      to: "/admin/ai-learning",
      label: t("admin.nav.ai_learning", "Self-Learning AI"),
      icon: Sparkles,
    },
    {
      to: "/admin/clusters",
      label: t("admin.nav.clusters", "Issue Clusters"),
      icon: GitMerge,
    },
  ];

  return (
    <div className="border-b border-slate-200 bg-white shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-1.5 sm:gap-2 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center space-x-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
