import React from "react";
import { cn } from "../../../lib/utils";

export function StatItem({ icon: Icon, iconClassName = "", value, label, className = "" }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 px-4 py-3 sm:py-2 justify-start sm:justify-center",
        className
      )}
    >
      <div className="shrink-0" aria-hidden="true">
        <Icon className={cn("w-8 h-8", iconClassName)} />
      </div>
      <div className="min-w-0">
        <div className="font-display text-2xl sm:text-3xl font-extrabold text-landing-navy tracking-tight leading-none">
          {value}
        </div>
        <div className="text-xs sm:text-sm font-medium text-landing-muted mt-1 leading-snug">
          {label}
        </div>
      </div>
    </div>
  );
}
