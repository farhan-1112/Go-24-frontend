import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Landmark, Headset } from "lucide-react";
import { Logo } from "../brand/Logo";
import { FooterShell } from "./FooterShell";

export function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  const footerLinks = [
    { to: "/", label: t("nav.home", "Home") },
    { to: "/privacy", label: t("footer.privacy", "Privacy Policy") },
    { to: "/officer/login", label: t("nav.officer_login", "Officer Login") },
  ];

  return (
    <FooterShell>
      <div className="max-w-7xl mx-auto px-4 md:px-10 py-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          {/* Left: Clean Brand + MCC Statutory Summary */}
          <div className="space-y-2.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-3">
              <Logo size="sm" tone="onDark" asLink to="/" />
              <span className="inline-flex items-center gap-1.5 text-white/95 font-display font-semibold text-sm sm:text-base">
                <Landmark className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>{t("footer.mcc_title", "Mysuru City Corporation (MCC)")}</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-sky-100/75 leading-relaxed">
              {t(
                "footer.mcc_legal_desc",
                "Public grievance management, urban utility telemetry, and citizen SLA administration system under the Karnataka Municipal Corporations Act."
              )}
            </p>
          </div>

          {/* Right: Clean Inline Helpline Info (no heavy boxes) */}
          <div className="flex flex-col sm:items-end gap-1 lg:text-right">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-wider text-sky-300">
              <Headset className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t("footer.helpline_label", "MCC Central Helpline")}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-2">
              <a
                href="tel:18004255000"
                className="font-mono text-base sm:text-lg font-bold text-emerald-300 hover:text-emerald-200 transition-colors"
              >
                1800-425-5000
              </a>
              <span className="text-xs text-sky-100/70">
                {t("footer.dispatch_24x7", "(24x7 Civic Dispatch)")}
              </span>
            </div>
          </div>
        </div>

        {/* Clean Divider + Simple Links (without Track Status) + Copyright */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-100/75">
          <nav
            aria-label={t("landing.footer.nav_aria", "Footer navigation")}
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {footerLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="font-medium text-sky-100/85 hover:text-emerald-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded-sm"
              >
                {label}
              </Link>
            ))}
          </nav>

          <p className="text-sky-200/70">
            &copy; {year}{" "}
            {t(
              "footer.rights",
              "Mysuru City Corporation (MCC), Go-24 Urban Infrastructure Operations."
            )}
          </p>
        </div>
      </div>
    </FooterShell>
  );
}
