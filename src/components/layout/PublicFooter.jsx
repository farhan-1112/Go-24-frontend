import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Logo } from "../brand/Logo";
import { Container } from "../landing/ui/Container";
import { FooterShell } from "./FooterShell";

export function PublicFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  const publicLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/#categories", label: t("landing.nav.categories", "Categories") },
    { to: "/#how-it-works", label: t("landing.nav.how_it_works", "How it works") },
    { to: "/privacy", label: t("footer.privacy") },
    { to: "/officer/login", label: t("nav.officer_login") },
  ];

  return (
    <FooterShell>
      <Container className="py-9 sm:py-10">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          {/* Left: Brand Logo + Simple Mysuru Tagline */}
          <div className="space-y-2.5 max-w-sm">
            <div className="flex items-center gap-3">
              <Logo size="md" tone="onDark" asLink to="/" />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-wider text-emerald-300">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                />
                MYSURU MCC
              </span>
            </div>
            <p className="text-sm text-sky-100/75 leading-relaxed">
              {t("landing.footer.tagline")}
            </p>
          </div>

          {/* Right: Clean Simple Text Links */}
          <nav
            aria-label={t("landing.footer.nav_aria", "Footer navigation")}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-sky-100/85"
          >
            {publicLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="min-h-[44px] inline-flex items-center font-medium hover:text-emerald-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md px-1"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-7 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-sky-200/75">
          <p>{t("landing.footer.copyright", { year })}</p>
          <p>{t("landing.footer.scope_note")}</p>
        </div>
      </Container>
    </FooterShell>
  );
}
