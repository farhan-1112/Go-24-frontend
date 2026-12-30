import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Menu,
  X,
  LogOut,
  Home,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  ClipboardList,
  GitMerge,
  Gauge,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NavUserChip } from "./NavUserChip";

/**
 * Authenticated application navbar used across Citizen, Officer, and Admin portals.
 * Uses translucent frosted glass, a navy-to-emerald top signature rule, role-aware
 * navigation pills, and a shared user identity chip.
 */
export function Header() {
  const { t } = useTranslation();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate("/");
  };

  const getRoleNavItems = () => {
    const path = location.pathname;
    if (user?.role === "admin") {
      return [
        {
          to: "/",
          label: t("nav.home", "Home"),
          icon: Home,
          active: path === "/",
        },
        {
          to: "/admin/dashboard",
          label: t("nav.admin_console", "Command Center"),
          icon: ShieldCheck,
          active: path.startsWith("/admin") && !path.startsWith("/admin/clusters"),
        },
        {
          to: "/officer/dashboard",
          label: t("nav.officer_console", "Grievance Console"),
          icon: ClipboardList,
          active: path.startsWith("/officer") && !path.startsWith("/officer/priority"),
        },
        {
          to: "/officer/priority",
          label: t("nav.priority_map", "Priority Map"),
          icon: Gauge,
          active: path.startsWith("/officer/priority"),
        },
        {
          to: "/admin/clusters",
          label: t("nav.duplicate_detection", "Duplicate Detection"),
          icon: GitMerge,
          active: path.startsWith("/admin/clusters"),
        },
      ];
    }

    if (user?.role === "officer") {
      return [
        {
          to: "/",
          label: t("nav.home", "Home"),
          icon: Home,
          active: path === "/",
        },
        {
          to: "/officer/dashboard",
          label: t("nav.dashboard", "Dashboard"),
          icon: ClipboardList,
          active: path.startsWith("/officer") && !path.startsWith("/officer/priority"),
        },
        {
          to: "/officer/priority",
          label: t("nav.priority_map", "Priority Map"),
          icon: Gauge,
          active: path.startsWith("/officer/priority"),
        },
        {
          to: "/admin/clusters",
          label: t("nav.duplicate_detection", "Duplicate Detection"),
          icon: GitMerge,
          active: path.startsWith("/admin/clusters"),
        },
      ];
    }

    // Citizen (default authenticated role)
    return [
      {
        to: "/",
        label: t("nav.home", "Home"),
        icon: Home,
        active: path === "/",
      },
      {
        to: "/citizen/dashboard",
        label: t("nav.dashboard", "Dashboard"),
        icon: LayoutDashboard,
        active:
          path === "/citizen/dashboard" ||
          (path.startsWith("/citizen/complaints/") && path !== "/citizen/complaints/new"),
      },
      {
        to: "/citizen/complaints/new",
        label: t("nav.report_issue", "Report Issue"),
        icon: PlusCircle,
        active: path === "/citizen/complaints/new",
        accent: "emerald",
      },
    ];
  };

  const roleNavItems = isAuthenticated ? getRoleNavItems() : [];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75 border-b border-slate-200/80 shadow-[0_6px_24px_-6px_rgba(15,42,92,0.08)]">
      {/* Signature Mysuru MCC gradient accent hairline */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-gradient-to-r from-[#0F2A5C] via-[#2563EB] to-[#059669]"
      />

      <div className="max-w-7xl mx-auto h-[68px] px-4 md:px-8 flex items-center justify-between gap-3">
        {/* Left: Go-24 Brand Logo + MCC Live Badge */}
        <Link
          to="/"
          className="flex items-center gap-3 shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl p-1 -ml-1"
          onClick={() => setMobileMenuOpen(false)}
        >
          <img
            src="/go24-logo.webp"
            alt={t("nav.app_name", "Go-24")}
            className="h-8 sm:h-9 w-auto object-contain transition-transform duration-150 group-hover:scale-[1.03]"
          />
          <div className="hidden sm:flex flex-col border-l border-slate-200/90 pl-3">
            <span className="inline-flex items-center gap-1.5 self-start px-2 py-0.5 rounded-full bg-amber-50/90 border border-amber-200/90 text-amber-800 font-display text-[10px] font-bold tracking-wider uppercase shadow-2xs">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"
              />
              MYSURU MCC
            </span>
            <span className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5">
              {t("nav.app_tagline", "Mysuru Civic Platform")}
            </span>
          </div>
        </Link>

        {/* Center: Floating Glass Navigation Pill Rail (Desktop) */}
        {isAuthenticated && roleNavItems.length > 0 && (
          <nav
            aria-label={t("landing.nav.primary_aria", "Primary navigation")}
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-slate-100/80 border border-slate-200/85 shadow-inner"
          >
            {roleNavItems.map((item) => {
              const Icon = item.icon;
              const activeClass =
                item.accent === "emerald"
                  ? "bg-gradient-to-r from-[#01875B] to-[#059669] text-white shadow-[0_2px_10px_rgba(1,135,91,0.28)]"
                  : "bg-white text-[#0F2A5C] shadow-[0_2px_8px_rgba(15,42,92,0.10)] ring-1 ring-slate-200/80";
              const inactiveClass =
                item.accent === "emerald"
                  ? "text-emerald-700 hover:bg-emerald-50/80 hover:text-emerald-800"
                  : "text-slate-600 hover:text-[#0F2A5C] hover:bg-white/70";

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={item.active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-display font-semibold transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    item.active ? activeClass : inactiveClass
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active
                        ? item.accent === "emerald"
                          ? "text-white"
                          : "text-[#2563EB]"
                        : item.accent === "emerald"
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right: Language Switcher + User Chip + Actions (Desktop) */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <LanguageSwitcher />

          {isAuthenticated ? (
            <div className="flex items-center gap-2 pl-2.5 border-l border-slate-200/85">
              <NavUserChip user={user} className="hidden lg:inline-flex" />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs lg:text-sm font-display font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/60 hover:bg-rose-50 border border-rose-200/70 hover:border-rose-300 transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t("nav.logout", "Log Out")}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200/85">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-display font-semibold text-[#0F2A5C] bg-white/80 border border-slate-200/90 hover:border-[#2563EB]/40 hover:bg-blue-50/50 transition-all whitespace-nowrap"
              >
                {t("nav.citizen_login", "Citizen Login")}
              </Link>
              <Link
                to="/officer/login"
                className="px-3 py-1.5 rounded-full text-xs lg:text-sm font-display font-medium text-slate-600 hover:text-[#0F2A5C] hover:bg-slate-100/80 transition-colors whitespace-nowrap"
              >
                {t("nav.officer_login", "Officer Login")}
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-full text-xs lg:text-sm font-display font-bold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#091E4B] hover:to-[#1E40AF] shadow-[0_4px_12px_-2px_rgba(15,42,92,0.3)] transition-all whitespace-nowrap"
              >
                {t("nav.register", "Register")}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Actions & Menu Trigger */}
        <div className="flex md:hidden items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200/90 bg-white/90 text-[#0F2A5C] hover:bg-slate-50 shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            aria-label={
              mobileMenuOpen
                ? t("landing.nav.close_menu", "Close navigation menu")
                : t("landing.nav.open_menu", "Open navigation menu")
            }
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Frosted Glass Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-xl px-4 py-4 space-y-3 shadow-lg">
          {isAuthenticated ? (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <NavUserChip user={user} />
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                  MYSURU MCC
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                {roleNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={item.active ? "page" : undefined}
                      className={`inline-flex items-center gap-2.5 w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-display font-semibold transition-all ${
                        item.active
                          ? item.accent === "emerald"
                            ? "bg-gradient-to-r from-[#01875B] to-[#059669] text-white shadow-sm"
                            : "bg-blue-50/90 text-[#0F2A5C] border border-blue-200/80"
                          : "text-slate-700 hover:bg-slate-100/80"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          item.active
                            ? item.accent === "emerald"
                              ? "text-white"
                              : "text-[#2563EB]"
                            : "text-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-display font-semibold text-rose-600 bg-rose-50/80 hover:bg-rose-100/80 border border-rose-200/80 transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t("nav.logout", "Log Out")}</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-display font-semibold text-[#0F2A5C] bg-white border border-slate-200 hover:bg-slate-50"
              >
                {t("nav.citizen_login", "Citizen Login")}
              </Link>
              <Link
                to="/officer/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-display font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                {t("nav.officer_login", "Officer Login")}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-display font-bold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] shadow-sm"
              >
                {t("nav.register", "Register")}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
