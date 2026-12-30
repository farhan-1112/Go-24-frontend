import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/utils";

/**
 * Shared Go-24 brand logo using the transparent RGBA webp mark without recoloring.
 * Wraps the dark-navy wordmark in a light pill surface when placed over dark sections.
 */
export function Logo({
  size = "md",
  tone = "default",
  asLink = true,
  to = "/",
  className = "",
  onClick,
}) {
  const { t } = useTranslation();

  const imgDimensions =
    size === "sm"
      ? { className: "h-7 w-[84px]", width: 84, height: 28 }
      : size === "lg"
      ? { className: "h-11 w-[132px]", width: 132, height: 44 }
      : { className: "h-9 sm:h-10 w-[108px] sm:w-[120px]", width: 120, height: 40 };

  const content = (
    <span
      className={cn(
        "inline-flex items-center shrink-0",
        tone === "onDark" && "bg-white px-2.5 py-1 rounded-lg shadow-xs",
        className
      )}
    >
      <img
        src="/go24-logo.webp"
        alt={t("nav.app_name", "Go-24")}
        width={imgDimensions.width}
        height={imgDimensions.height}
        className={cn(imgDimensions.className, "object-contain")}
      />
    </span>
  );

  if (!asLink) return content;

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label={t("nav.home_aria", "Go-24 home")}
      className="inline-flex items-center min-h-[44px] rounded-lg focus:outline-none focus:ring-2 focus:ring-landing-brand"
    >
      {content}
    </Link>
  );
}
