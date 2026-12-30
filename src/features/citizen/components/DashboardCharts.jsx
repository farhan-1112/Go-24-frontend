import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Wrench, Trash2, Layers } from "lucide-react";
import { parseUtcDate } from "../../../utils/dateTime";

function isInCurrentMonth(isoString) {
  const d = parseUtcDate(isoString);
  if (!d) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function DashboardCharts({ complaints = [] }) {
  const { t } = useTranslation();
  const [period, setPeriod] = useState("all");

  const scoped = useMemo(() => {
    if (period === "month") {
      return complaints.filter((c) => isInCurrentMonth(c.created_at));
    }
    return complaints;
  }, [complaints, period]);

  const total = scoped.length;

  const statusBreakdown = useMemo(() => {
    const counts = {
      resolved: 0,
      in_progress: 0,
      under_review: 0,
      closed: 0,
      rejected: 0,
    };

    for (const c of scoped) {
      if (c.status === "resolved") counts.resolved += 1;
      else if (c.status === "closed") counts.closed += 1;
      else if (c.status === "in_progress") counts.in_progress += 1;
      else if (c.status === "rejected") counts.rejected += 1;
      else counts.under_review += 1; // submitted, under_review, reopened
    }

    const items = [
      {
        key: "resolved",
        label: t("status.resolved", "Resolved"),
        count: counts.resolved,
        color: "#01875B",
        dotClass: "bg-landing-green",
      },
      {
        key: "in_progress",
        label: t("status.in_progress", "In Progress"),
        count: counts.in_progress,
        color: "#2563EB",
        dotClass: "bg-landing-brand",
      },
      {
        key: "under_review",
        label: t("citizen.dashboard.kpi_review", "Under Review"),
        count: counts.under_review,
        color: "#F59E0B",
        dotClass: "bg-amber-500",
      },
      {
        key: "closed",
        label: t("status.closed", "Closed"),
        count: counts.closed,
        color: "#64748B",
        dotClass: "bg-slate-500",
      },
    ];

    if (counts.rejected > 0) {
      items.push({
        key: "rejected",
        label: t("status.rejected", "Rejected"),
        count: counts.rejected,
        color: "#EF4444",
        dotClass: "bg-red-500",
      });
    }

    return items.map((item) => ({
      ...item,
      pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
    }));
  }, [scoped, total, t]);

  const categoryBreakdown = useMemo(() => {
    let garbageCount = 0;
    let potholeCount = 0;
    let otherCount = 0;

    for (const c of scoped) {
      if (c.category === "garbage") garbageCount += 1;
      else if (c.category === "pothole") potholeCount += 1;
      else otherCount += 1;
    }

    const rows = [
      {
        key: "garbage",
        label: t("categories.garbage", "Garbage & Sanitation"),
        count: garbageCount,
        icon: Trash2,
        iconColor: "text-landing-green",
        barColor: "bg-landing-green",
      },
      {
        key: "pothole",
        label: t("categories.pothole", "Roads & Potholes"),
        count: potholeCount,
        icon: Wrench,
        iconColor: "text-landing-brand",
        barColor: "bg-landing-brand",
      },
    ];

    if (otherCount > 0) {
      rows.push({
        key: "other",
        label: t("landing.categories.coming_soon.title", "Other Categories"),
        count: otherCount,
        icon: Layers,
        iconColor: "text-slate-500",
        barColor: "bg-slate-400",
      });
    }

    const maxCat = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({
      ...r,
      widthPct: r.count > 0 ? Math.max(8, Math.round((r.count / maxCat) * 100)) : 0,
    }));
  }, [scoped, t]);

  // Donut arc math (radius 44, circumference ~276.46)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Grievance Status Overview Donut Chart */}
      <div className="lg:col-span-6 glass-panel rounded-3xl border border-white/95 shadow-[0_12px_32px_rgba(15,42,92,0.06)] p-6 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-landing-navy">
            {t("citizen.dashboard.chart_status_title", "Grievance Status Overview")}
          </h2>

          <select
            aria-label="Filter status chart period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="text-xs font-semibold text-landing-brand bg-blue-50/90 border border-blue-200/80 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-landing-brand cursor-pointer"
          >
            <option value="all">{t("citizen.dashboard.period_all", "All Time")}</option>
            <option value="month">{t("citizen.dashboard.period_month", "This Month")}</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 py-1">
          {/* Vector Donut Chart */}
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="14"
              />
              {total > 0 &&
                statusBreakdown
                  .filter((item) => item.count > 0)
                  .map((item) => {
                    const segLen = (item.count / total) * circumference;
                    const dashArray = `${Math.max(0, segLen - 2)} ${circumference}`;
                    const dashOffset = -runningOffset;
                    runningOffset += segLen;
                    return (
                      <circle
                        key={item.key}
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke={item.color}
                        strokeWidth="14"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="butt"
                      />
                    );
                  })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-2xl font-extrabold text-landing-navy leading-none">
                {total}
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-0.5">Total</span>
            </div>
          </div>

          {/* Legend rows */}
          <ul className="flex-1 w-full space-y-2.5 text-xs sm:text-sm">
            {statusBreakdown.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                  <span
                    aria-hidden="true"
                    className={`w-3 h-3 rounded-xs shrink-0 ${item.dotClass}`}
                  />
                  <span>{item.label}</span>
                </span>
                <span className="font-mono font-semibold text-landing-navy">
                  {item.pct}%{" "}
                  <span className="text-slate-500 font-normal">({item.count})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right: Grievances by Category Bar Chart */}
      <div className="lg:col-span-6 glass-panel rounded-3xl border border-white/95 shadow-[0_12px_32px_rgba(15,42,92,0.06)] p-6 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-landing-navy">
            {t("citizen.dashboard.chart_category_title", "Grievances by Category")}
          </h2>

          <span className="text-xs font-semibold text-landing-brand bg-blue-50/90 border border-blue-200/80 rounded-lg px-2.5 py-1">
            {period === "month"
              ? t("citizen.dashboard.period_month", "This Month")
              : t("citizen.dashboard.period_all", "All Time")}
          </span>
        </div>

        <ul className="space-y-4 my-auto">
          {categoryBreakdown.map(({ key, label, count, icon: Icon, iconColor, barColor, widthPct }) => (
            <li key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-landing-navy">
                  <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <span className="font-mono font-bold text-landing-navy">{count}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden border border-slate-200/60">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
          <span>{t("landing.categories.coming_soon.title", "More categories coming soon")}</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium">
            {t("landing.categories.coming_soon_badge", "Not available yet")}
          </span>
        </div>
      </div>
    </div>
  );
}
