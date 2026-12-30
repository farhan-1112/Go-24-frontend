import React from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap, Hospital, Bus, ShoppingBag, MapPin, Landmark, Trees, Route } from "lucide-react";

const CATEGORY_CONFIG = {
  school: { icon: GraduationCap, color: "text-violet-700 bg-violet-50 border-violet-200" },
  college: { icon: GraduationCap, color: "text-violet-700 bg-violet-50 border-violet-200" },
  university: { icon: GraduationCap, color: "text-violet-700 bg-violet-50 border-violet-200" },
  hospital: { icon: Hospital, color: "text-rose-700 bg-rose-50 border-rose-200" },
  clinic: { icon: Hospital, color: "text-rose-700 bg-rose-50 border-rose-200" },
  bus_stop: { icon: Bus, color: "text-sky-700 bg-sky-50 border-sky-200" },
  railway_station: { icon: Bus, color: "text-sky-700 bg-sky-50 border-sky-200" },
  market: { icon: ShoppingBag, color: "text-teal-700 bg-teal-50 border-teal-200" },
  park: { icon: Trees, color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  temple: { icon: Landmark, color: "text-amber-700 bg-amber-50 border-amber-200" },
  road: { icon: Route, color: "text-slate-700 bg-slate-100 border-slate-200" },
};

export function NearbySensitiveLocations({ items = [], compact = false }) {
  const { t } = useTranslation();
  if (!items || items.length === 0) {
    return (
      <p className="text-xs text-slate-500 italic py-2">
        {t("priority.nearby.empty", "No verified sensitive OSM locations found within 500m of this complaint.")}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-1.5">
        {items.slice(0, compact ? 5 : 12).map((pl, idx) => {
          const cfg = CATEGORY_CONFIG[pl.category] || {
            icon: MapPin,
            color: "text-slate-700 bg-slate-100 border-slate-200",
          };
          const Icon = cfg.icon;
          return (
            <div
              key={`${pl.osm_key || pl.name}-${idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/85 border border-slate-200/80 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${cfg.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="font-display font-semibold text-landing-navy truncate">
                    {pl.name}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {pl.category_label} · {pl.source || "OpenStreetMap"}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-slate-800">{pl.distance_m}m</div>
                <div className="text-[10px] text-slate-400">{pl.proximity_band}</div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-slate-400">
        {t("priority.nearby.attribution", "Source: OpenStreetMap contributors (ODbL-1.0, local verified Mysuru cache). Proximity indicates context only, not guaranteed direct impact.")}
      </p>
    </div>
  );
}
