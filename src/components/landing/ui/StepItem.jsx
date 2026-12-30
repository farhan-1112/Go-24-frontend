import React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "../../../lib/utils";

export function StepItem({
  number,
  circleClassName,
  icon: Icon,
  iconClassName = "",
  title,
  description,
  isLast = false,
}) {
  return (
    <li
      className={cn(
        "relative flex flex-row md:flex-col items-start md:items-center md:text-center gap-4 md:gap-3 pl-10 md:pl-0",
        !isLast &&
          "pb-6 md:pb-0 before:content-[''] before:absolute before:left-[15px] before:top-8 before:bottom-0 before:w-0.5 before:bg-slate-200 md:before:hidden"
      )}
    >
      {/* Numbered circle (anchored to vertical line on mobile, top-left badge on desktop icon row) */}
      <div className="md:flex md:items-center md:justify-center md:gap-2.5 md:mb-1">
        <span
          className={cn(
            "absolute left-0 top-0 md:static w-8 h-8 rounded-full text-white font-display text-sm font-bold flex items-center justify-center shrink-0 shadow-xs",
            circleClassName
          )}
        >
          {number}
        </span>

        <div
          className="hidden md:flex w-11 h-11 rounded-xl bg-landing-band border border-landing-divider items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Icon className={cn("w-6 h-6", iconClassName)} />
        </div>

        {!isLast && (
          <ArrowRight
            aria-hidden="true"
            className="hidden md:block absolute -right-4 top-3.5 w-4 h-4 text-slate-300 pointer-events-none"
          />
        )}
      </div>

      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 md:justify-center">
          <Icon className={cn("w-5 h-5 md:hidden shrink-0", iconClassName)} aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-bold text-landing-navy leading-snug">
            {title}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-landing-muted leading-relaxed">
          {description}
        </p>
      </div>
    </li>
  );
}
