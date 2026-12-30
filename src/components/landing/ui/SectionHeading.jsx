import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "../../../lib/utils";

export function SectionHeading({
  id,
  title,
  subtitle,
  actionLabel,
  actionTo,
  className = "",
}) {
  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8",
        className
      )}
    >
      <div className="space-y-1.5 min-w-0">
        <h2
          id={id}
          className="font-display text-2xl sm:text-landing-h2 font-bold text-landing-navy tracking-tight leading-snug"
        >
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm sm:text-base text-landing-muted leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-landing-brand hover:text-landing-navy transition-colors shrink-0 min-h-[44px] py-2 focus:outline-none focus:ring-2 focus:ring-landing-brand rounded-md"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
