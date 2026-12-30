import React from "react";
import { useTranslation } from "react-i18next";

export function PriorityMapLegend({ showSensitive = false, showBands = false }) {
  const { t } = useTranslation();
  const priorityItems = [
    { label: t("priority.legend.low_range", "LOW (0–34)"), color: "#16a34a" },
    { label: t("priority.legend.medium_range", "MEDIUM (35–69)"), color: "#eab308" },
    { label: t("priority.legend.high_range", "HIGH (70–100)"), color: "#dc2626" },
  ];
  const sensitiveItems = [
    { label: t("priority.legend.school_college", "School / College"), color: "#7c3aed" },
    { label: t("priority.legend.hospital_clinic", "Hospital / Clinic"), color: "#e11d48" },
    { label: t("priority.legend.transit_bus", "Transit / Bus Stop"), color: "#0284c7" },
    { label: t("priority.legend.market_public", "Market / Public"), color: "#0d9488" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-600 px-4 py-2.5 bg-white/80 border-t border-slate-200/70">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display font-bold uppercase tracking-wider text-[10px] text-slate-500">
          {t("priority.legend.priority", "Priority:")}
        </span>
        {priorityItems.map((it) => (
          <span key={it.label} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border border-white shadow-2xs"
              style={{ backgroundColor: it.color }}
              aria-hidden="true"
            />
            {it.label}
          </span>
        ))}
      </div>
      {showSensitive && (
        <div className="flex flex-wrap items-center gap-3 pl-0 sm:pl-3 sm:border-l border-slate-200">
          <span className="font-display font-bold uppercase tracking-wider text-[10px] text-slate-500">
            {t("priority.legend.osm_places", "OSM Places:")}
          </span>
          {sensitiveItems.map((it) => (
            <span key={it.label} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm border border-white shadow-2xs"
                style={{ backgroundColor: it.color }}
                aria-hidden="true"
              />
              {it.label}
            </span>
          ))}
        </div>
      )}
      {showBands && (
        <span className="text-[10px] text-slate-500 sm:ml-auto">
          {t("priority.legend.rings_note", "Rings: 100m · 250m · 500m (proximity only)")}
        </span>
      )}
    </div>
  );
}
