import React from "react";
import { useTranslation } from "react-i18next";

const ROLE_STYLES = {
  admin: {
    avatarGradient: "from-indigo-700 to-violet-600",
    roleText: "text-indigo-700",
    labelKey: "nav.role_admin",
    fallbackLabel: "Admin",
  },
  officer: {
    avatarGradient: "from-[#0F2A5C] to-[#2563EB]",
    roleText: "text-[#1D4ED8]",
    labelKey: "nav.role_officer",
    fallbackLabel: "Officer",
  },
  citizen: {
    avatarGradient: "from-emerald-600 to-teal-600",
    roleText: "text-emerald-700",
    labelKey: "nav.role_citizen",
    fallbackLabel: "Citizen",
  },
};

function getInitials(user) {
  const raw = (user?.name || user?.email || "U").trim();
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return raw.slice(0, 2).toUpperCase();
}

/**
 * Shared frosted pill showing the signed-in user's initials, display name, and role.
 */
export function NavUserChip({ user, compact = false, className = "" }) {
  const { t } = useTranslation();
  if (!user) return null;

  const roleStyle = ROLE_STYLES[user.role] || ROLE_STYLES.citizen;
  const initials = getInitials(user);
  const displayName = user.name || user.email || t(roleStyle.labelKey, roleStyle.fallbackLabel);

  return (
    <div
      className={`inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/85 shadow-[0_2px_8px_rgba(15,42,92,0.06)] ${className}`}
    >
      <span
        aria-hidden="true"
        className={`w-7 h-7 rounded-full bg-gradient-to-br ${roleStyle.avatarGradient} text-white font-display font-bold text-[11px] flex items-center justify-center shrink-0 ring-2 ring-white shadow-xs`}
      >
        {initials}
      </span>
      <div className="flex flex-col leading-none min-w-0">
        <span className="text-xs font-bold text-slate-800 truncate max-w-[116px]">
          {displayName}
        </span>
        {!compact && (
          <span
            className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${roleStyle.roleText}`}
          >
            {t(roleStyle.labelKey, roleStyle.fallbackLabel)}
          </span>
        )}
      </div>
    </div>
  );
}
