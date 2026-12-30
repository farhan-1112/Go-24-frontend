import React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle } from "lucide-react";

const FACTOR_META = [
  { key: "severity", fallback: "Severity & Hazard", weight: 25, bar: "bg-rose-500" },
  { key: "traffic_road_exposure", fallback: "Traffic & Road Exposure", weight: 20, bar: "bg-orange-500" },
  { key: "sensitive_facility_exposure", fallback: "Sensitive Facilities", weight: 20, bar: "bg-violet-500" },
  { key: "residential_population_exposure", fallback: "Residential & Public Exposure", weight: 15, bar: "bg-blue-500" },
  { key: "safety_environmental_impact", fallback: "Safety & Environment", weight: 15, bar: "bg-amber-500" },
  { key: "unresolved_duration", fallback: "Unresolved Duration", weight: 5, bar: "bg-cyan-500" },
];

export function PriorityBreakdown({
  factors = {},
  contributions = {},
  evidence = {},
  weights = {},
  missingFactors = [],
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2.5">
      {FACTOR_META.map((fm) => {
        const val = factors?.[fm.key];
        const wt = weights?.[fm.key] ?? fm.weight;
        const contrib = contributions?.[fm.key];
        const isMissing = val === null || val === undefined || missingFactors.includes(fm.key);
        const ev = evidence?.[fm.key];

        return (
          <div key={fm.key} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display font-semibold text-landing-navy truncate">
                  {t(`priority.factors.${fm.key}`, fm.fallback)}
                </span>
                <span className="text-[10px] font-mono text-slate-400">({wt}%)</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                {isMissing ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-sans font-semibold">
                    <AlertCircle className="w-3 h-3" /> {t("priority.factors.missing", "Missing")}
                  </span>
                ) : (
                  <>
                    <span className="text-slate-600">{Math.round(Number(val))}/100</span>
                    <span className="text-blue-800 font-bold">
                      +{Number(contrib ?? 0).toFixed(1)}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${isMissing ? "bg-slate-200" : fm.bar}`}
                style={{ width: isMissing ? "0%" : `${Math.max(4, Math.min(100, Number(val)))}%` }}
              />
            </div>
            {ev && <p className="text-[10px] text-slate-500 leading-snug">{ev}</p>}
          </div>
        );
      })}
    </div>
  );
}
