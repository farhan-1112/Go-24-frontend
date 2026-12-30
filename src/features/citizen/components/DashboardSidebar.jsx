import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Search,
  Bell,
  ShieldCheck,
  User,
} from "lucide-react";
import { HERO_IMAGE_SRC } from "../../../assets/landing/LandingMedia";

export function DashboardSidebar({
  citizenName,
  unreadCount = 0,
  activeSection = "overview",
  onSelectOverview,
  onSelectComplaints,
  onSelectTrack,
  onSelectUnread,
}) {
  const { t } = useTranslation();

  const initials = citizenName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "CT";

  const navItemClass = (isActive) =>
    `w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-display font-semibold transition-all text-left ${
      isActive
        ? "bg-landing-green text-white shadow-landing-btn"
        : "text-slate-700 hover:bg-white/90 hover:text-landing-navy"
    }`;

  return (
    <aside
      aria-label={t("nav.dashboard", "Dashboard")}
      className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between gap-5 glass-panel rounded-3xl border border-white/95 shadow-[0_16px_44px_rgba(15,42,92,0.08)] p-4 self-start sticky top-20"
    >
      <div className="space-y-4">
        {/* Citizen Identity Chip */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-br from-blue-50/90 to-emerald-50/75 border border-white/95 shadow-2xs">
          <div className="w-10 h-10 rounded-full bg-landing-navy text-white font-display text-sm font-bold flex items-center justify-center shrink-0">
            {initials || <User className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-landing-navy truncate">
              {citizenName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {t("roles.citizen", "Citizen")}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          <button
            type="button"
            onClick={onSelectOverview}
            className={navItemClass(activeSection === "overview")}
          >
            <span className="inline-flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("citizen.dashboard.nav_dashboard", "Dashboard")}</span>
            </span>
          </button>

          <Link
            to="/citizen/complaints/new"
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-display font-semibold text-slate-700 hover:bg-white/90 hover:text-landing-navy transition-all"
          >
            <PlusCircle className="w-4 h-4 text-landing-green shrink-0" aria-hidden="true" />
            <span>{t("citizen.dashboard.nav_register", "Register Complaint")}</span>
          </Link>

          <button
            type="button"
            onClick={onSelectComplaints}
            className={navItemClass(activeSection === "complaints")}
          >
            <span className="inline-flex items-center gap-2.5">
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("citizen.dashboard.nav_my_complaints", "My Complaints")}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onSelectTrack}
            className={navItemClass(activeSection === "track")}
          >
            <span className="inline-flex items-center gap-2.5">
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("citizen.dashboard.nav_track", "Track Complaint")}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onSelectUnread}
            className={navItemClass(activeSection === "updates")}
          >
            <span className="inline-flex items-center gap-2.5">
              <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("citizen.dashboard.nav_updates", "Updates")}</span>
            </span>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          <Link
            to="/privacy"
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-display font-semibold text-slate-700 hover:bg-white/90 hover:text-landing-navy transition-all"
          >
            <ShieldCheck className="w-4 h-4 text-landing-brand shrink-0" aria-hidden="true" />
            <span>{t("citizen.dashboard.nav_privacy", "Privacy Policy")}</span>
          </Link>
        </nav>
      </div>

      {/* Mysuru Civic Vignette Card */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-blue-50/90 to-white border border-white/95 shadow-xs p-4 text-center space-y-2.5">
        <p className="font-display text-xs font-extrabold text-landing-navy leading-snug">
          {t("auth.tagline_handwritten", "A Cleaner, Safer Mysuru Starts With You")}
        </p>
        {HERO_IMAGE_SRC && (
          <div className="w-full h-24 rounded-xl overflow-hidden border border-slate-200/70">
            <img
              src={HERO_IMAGE_SRC}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}
      </div>
    </aside>
  );
}
