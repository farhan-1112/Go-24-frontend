import React from "react";
import { useTranslation } from "react-i18next";

const LEVEL_STYLES = {
  HIGH: "bg-rose-100 text-rose-800 border-rose-300",
  MEDIUM: "bg-amber-100 text-amber-800 border-amber-300",
  LOW: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

const DOT_STYLES = {
  HIGH: "bg-rose-600",
  MEDIUM: "bg-amber-500",
  LOW: "bg-emerald-600",
};

export function PriorityBadge({ level = "LOW", score = null, size = "md", showDot = true, className = "" }) {
  const { t } = useTranslation();
  const raw = String(level || "LOW").toUpperCase();
  const norm = raw === "CRITICAL" ? "HIGH" : raw;
  const style = LEVEL_STYLES[norm] || LEVEL_STYLES.LOW;
  const dot = DOT_STYLES[norm] || DOT_STYLES.LOW;
  const sizeCls =
    size === "sm"
      ? "text-[10px] px-2 py-0.5 gap-1"
      : size === "lg"
      ? "text-sm px-3.5 py-1 gap-2"
      : "text-xs px-2.5 py-0.5 gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-display font-bold rounded-full border shadow-2xs select-none whitespace-nowrap ${style} ${sizeCls} ${className}`}
    >
      {showDot && <span className={`w-2 h-2 rounded-full ${dot}`} aria-hidden="true" />}
      <span>{t(`priority.levels.${norm}`, norm)}</span>
      {score !== null && score !== undefined && Number.isFinite(Number(score)) && (
        <span className="font-mono opacity-85">{Math.round(Number(score))}</span>
      )}
    </span>
  );
}
