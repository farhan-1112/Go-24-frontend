import React from "react";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { ArrowRight, PlusCircle, LogIn, ClipboardList, Shield, MapPin } from "lucide-react";
import { Container } from "./ui/Container";
import { HERO_IMAGE_SRC, HeroMedia } from "../../assets/landing/LandingMedia";

export function HeroSection({ user, isAuthenticated }) {
  const { t } = useTranslation();

  const role = user?.role;
  const isStaff = isAuthenticated && (role === "officer" || role === "admin");

  let primaryTo = "/citizen/complaints/new";
  let primaryLabel = t("landing.hero.cta_report");
  let PrimaryIcon = PlusCircle;

  if (role === "officer") {
    primaryTo = "/officer/dashboard";
    primaryLabel = t("landing.hero.cta_officer_dashboard");
    PrimaryIcon = Shield;
  } else if (role === "admin") {
    primaryTo = "/admin/dashboard";
    primaryLabel = t("landing.hero.cta_admin_dashboard");
    PrimaryIcon = Shield;
  }

  let secondaryTo = "/login";
  let secondaryLabel = t("landing.hero.cta_login_track");
  let SecondaryIcon = LogIn;

  if (isAuthenticated && role === "citizen") {
    secondaryTo = "/citizen/dashboard";
    secondaryLabel = t("landing.hero.cta_my_complaints");
    SecondaryIcon = ClipboardList;
  } else if (isStaff) {
    secondaryTo = "/#categories";
    secondaryLabel = t("landing.hero.cta_view_categories");
    SecondaryIcon = ArrowRight;
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-gradient-to-br from-[#DCEBFA] via-[#EEF5FC] to-[#FCEFD9] border-b border-white/70"
    >
      {/* Full-bleed blurred atmospheric Mysuru Palace backdrop */}
      {HERO_IMAGE_SRC && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
          <img
            src={HERO_IMAGE_SRC}
            alt=""
            className="w-full h-full object-cover object-center scale-110 blur-2xl opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/70 via-[#EEF5FC]/60 to-[#0F2A5C]/15" />
        </div>
      )}

      {/* Ambient glassmorphic glow */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-landing-brand-soft/65 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-amber-200/40 blur-3xl pointer-events-none"
      />

      <Container className="relative z-10 pt-6 pb-12 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-16">
        {/* Single unified glassmorphism hero showcase */}
        <div className="relative rounded-3xl overflow-hidden bg-white/75 backdrop-blur-xl border border-white/90 shadow-[0_24px_64px_rgba(15,42,92,0.12)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left column: Hero headline, subtitle, description, and side-by-side CTAs */}
          <div className="lg:col-span-6 xl:col-span-6 p-6 sm:p-8 lg:p-10 xl:p-12 flex flex-col justify-center relative z-10">
            <h1
              id="hero-heading"
              className="font-display text-3xl sm:text-4xl xl:text-[2.8rem] font-extrabold text-landing-navy tracking-tight leading-[1.14]"
            >
              <Trans
                i18nKey="landing.hero.headline"
                components={{ highlight: <span className="text-landing-green" /> }}
              />
            </h1>

            <p className="mt-3 text-base sm:text-xl font-semibold text-landing-navy/90 leading-snug">
              {t("landing.hero.subtitle")}
            </p>

            <p className="mt-3 text-sm sm:text-base text-landing-muted leading-relaxed">
              {t("landing.hero.description")}
            </p>

            {/* Side-by-side CTA buttons on desktop, stacked cleanly on very narrow screens */}
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <Link
                to={primaryTo}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-white bg-landing-green hover:bg-landing-green-hover rounded-landing-btn shadow-landing-btn transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-landing-green"
              >
                <PrimaryIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to={secondaryTo}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-landing-navy bg-white/90 backdrop-blur-md border border-slate-300/90 hover:bg-white hover:border-landing-navy/40 rounded-landing-btn shadow-xs transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-landing-brand"
              >
                <SecondaryIcon className="w-4 h-4 shrink-0 text-landing-navy" aria-hidden="true" />
                <span>{secondaryLabel}</span>
              </Link>
            </div>
          </div>

          {/* Right column: Full uncropped Mysuru Palace inside the same glass card */}
          <div className="lg:col-span-6 xl:col-span-6 relative flex items-center bg-slate-100/50">
            <div className="relative w-full aspect-[1045/846] lg:h-full lg:aspect-[1045/846]">
              <HeroMedia className="w-full h-full object-cover object-center select-none" />

              {/* Feather top edge on mobile & left edge on desktop seamlessly into frosted glass */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/70 via-transparent via-20% to-transparent lg:bg-gradient-to-r lg:from-white/80 lg:via-white/15 lg:via-18% lg:to-transparent"
              />

              {/* Subtle frosted glass service area pill */}
              <div className="absolute bottom-4 left-4 pointer-events-none">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-white/90 shadow-md text-xs sm:text-sm font-semibold text-landing-navy">
                  <MapPin className="w-4 h-4 text-landing-green shrink-0" aria-hidden="true" />
                  <span>{t("landing.trust.mysuru_area")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
