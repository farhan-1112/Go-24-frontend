import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Megaphone, ArrowRight } from "lucide-react";
import { Container } from "./ui/Container";
import { CtaBannerMedia } from "../../assets/landing/LandingMedia";

export function CtaBanner({ user, isAuthenticated }) {
  const { t } = useTranslation();

  const role = user?.role;
  let ctaTo = "/citizen/complaints/new";
  let ctaLabel = t("landing.banner.cta_report");

  if (isAuthenticated && role === "officer") {
    ctaTo = "/officer/dashboard";
    ctaLabel = t("landing.hero.cta_officer_dashboard");
  } else if (isAuthenticated && role === "admin") {
    ctaTo = "/admin/dashboard";
    ctaLabel = t("landing.hero.cta_admin_dashboard");
  }

  return (
    <section aria-labelledby="cta-banner-heading" className="pb-14 pt-6 bg-gradient-to-b from-white to-[#F4F9FD]/50">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-landing-dark text-white shadow-[0_18px_48px_rgba(13,43,71,0.22)] border border-white/15">
          {/* Illuminated twilight aerial Mysuru skyline blended seamlessly from the right */}
          <div className="absolute inset-y-0 right-0 w-full sm:w-[74%] pointer-events-none opacity-65 sm:opacity-100">
            <CtaBannerMedia />
          </div>

          <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-11 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-[linear-gradient(90deg,#0D2B47_0%,rgba(13,43,71,0.94)_55%,rgba(13,43,71,0.72)_100%)] sm:bg-[linear-gradient(90deg,#0D2B47_0%,#0D2B47_34%,rgba(13,43,71,0.82)_48%,rgba(13,43,71,0.28)_66%,transparent_88%)]">
            <div className="max-w-xl">
              <h2
                id="cta-banner-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight drop-shadow-xs"
              >
                {t("landing.banner.title")}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-100 leading-relaxed drop-shadow-xs">
                {t("landing.banner.subtitle")}
              </p>
            </div>

            <Link
              to={ctaTo}
              className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-6 py-3 text-sm sm:text-base font-semibold text-white bg-landing-green/95 hover:bg-landing-green-hover backdrop-blur-sm border border-white/80 rounded-landing-btn shadow-[0_8px_24px_rgba(1,135,91,0.35)] transition-all shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-landing-dark focus-visible:ring-white"
            >
              <Megaphone className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
