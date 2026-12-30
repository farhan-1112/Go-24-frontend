import React from "react";
import { useTranslation } from "react-i18next";
import { Trash2, Check } from "lucide-react";
import { cn } from "../../../lib/utils";

function RoadIcon({ className }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8.5 3.5L4.2 24.5H23.8L19.5 3.5H8.5Z"
        fill="currentColor"
        opacity="0.88"
      />
      <path
        d="M14 5.5V9.5M14 12.2V16.2M14 18.8V22.8"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CategoryPicker({ value, onChange, error }) {
  const { t } = useTranslation();

  const categories = [
    {
      id: "pothole",
      title: t("citizen.categories.pothole_title", "Pothole / Road Damage"),
      dept: t("citizen.categories.pothole_dept", "Roads & Infrastructure"),
      desc: t(
        "citizen.categories.pothole_desc",
        "Report potholes, damaged roads, or unsafe road conditions."
      ),
      iconBoxClass: "bg-slate-100/95 border-slate-200/80 text-slate-600",
      badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
      renderIcon: () => <RoadIcon className="w-8 h-8" />,
    },
    {
      id: "garbage",
      title: t("citizen.categories.garbage_title", "Garbage / Solid Waste"),
      dept: t("citizen.categories.garbage_dept", "Sanitation & Solid Waste"),
      desc: t(
        "citizen.categories.garbage_desc",
        "Report uncollected garbage, overflowing bins, or solid waste in public areas."
      ),
      iconBoxClass: "bg-emerald-50/95 border-emerald-200/80 text-landing-green",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      renderIcon: () => <Trash2 className="w-8 h-8" strokeWidth={1.85} />,
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const isSelected = value === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(cat.id)}
              className={cn(
                "relative text-left p-5 rounded-2xl border-2 transition-all duration-200 flex flex-col justify-between gap-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/40",
                isSelected
                  ? "border-emerald-500 bg-gradient-to-br from-emerald-50/65 via-white/95 to-white shadow-[0_12px_30px_rgba(22,138,74,0.12)]"
                  : "glass-panel border-slate-200/90 hover:border-emerald-300 hover:shadow-[0_10px_28px_rgba(15,42,92,0.07)]"
              )}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 right-3.5 w-6 h-6 rounded-full bg-landing-green text-white flex items-center justify-center shadow-sm"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}

              <div className="flex items-center gap-3.5 pr-6">
                <div
                  className={cn(
                    "w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 transition-transform",
                    cat.iconBoxClass,
                    isSelected && "scale-[1.02] shadow-2xs"
                  )}
                >
                  {cat.renderIcon()}
                </div>

                <div className="min-w-0 space-y-1.5">
                  <h3 className="font-display font-bold text-base text-landing-navy leading-snug">
                    {cat.title}
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-display font-semibold",
                      cat.badgeClass
                    )}
                  >
                    {cat.dept}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{cat.desc}</p>
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
}
