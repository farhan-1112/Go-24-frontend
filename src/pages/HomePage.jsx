import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { HeroSection } from "../components/landing/HeroSection";
import { TrustStrip } from "../components/landing/TrustStrip";
import { CategoriesSection } from "../components/landing/CategoriesSection";
import { HowItWorksSection } from "../components/landing/HowItWorksSection";
import { CtaBanner } from "../components/landing/CtaBanner";

export function HomePage() {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // Keep page metadata aligned with active locale
  useEffect(() => {
    const lang = i18n.language === "kn" ? "kn" : "en";
    document.documentElement.lang = lang;
    document.title = t("landing.seo.title");

    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute("content", t("landing.seo.description"));
    }
  }, [i18n.language, t]);

  // Smoothly scroll to section when navigated with a hash (e.g. /#categories)
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace(/^#/, "");
    const el = document.getElementById(id);
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  }, [location.hash]);

  return (
    <main className="flex-1 bg-white">
      <HeroSection user={user} isAuthenticated={isAuthenticated} />
      <TrustStrip />
      <CategoriesSection user={user} isAuthenticated={isAuthenticated} />
      <HowItWorksSection />
      <CtaBanner user={user} isAuthenticated={isAuthenticated} />
    </main>
  );
}
