import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Construction, Trash2, Layers } from "lucide-react";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";
import { Card } from "./ui/Card";
import { IconBadge } from "./ui/IconBadge";

export function CategoriesSection({ user, isAuthenticated }) {
  const { t } = useTranslation();

  const role = user?.role;
  const isStaff = isAuthenticated && (role === "officer" || role === "admin");
  const actionTo =
    role === "officer"
      ? "/officer/dashboard"
      : role === "admin"
        ? "/admin/dashboard"
        : "/citizen/complaints/new";

  const actionLabel =
    role === "officer"
      ? t("landing.hero.cta_officer_dashboard")
      : role === "admin"
        ? t("landing.hero.cta_admin_dashboard")
        : t("landing.categories.action");

  const potholesCard = (
    <Card className="h-full flex flex-col bg-amber-50/75 border-amber-200/70 ring-amber-200/40 hover:bg-amber-50/95">
      <IconBadge
        icon={Construction}
        className="w-12 h-12 bg-amber-100/90 border border-amber-300/70"
        iconClassName="text-amber-700"
      />
      <h3 className="mt-4 font-display text-lg font-bold text-landing-navy leading-snug">
        {t("landing.categories.potholes.title")}
      </h3>
      <p className="mt-1.5 text-sm text-landing-muted leading-relaxed">
        {t("landing.categories.potholes.desc")}
      </p>
    </Card>
  );

  const garbageCard = (
    <Card className="h-full flex flex-col bg-emerald-50/75 border-emerald-200/70 ring-emerald-200/40 hover:bg-emerald-50/95">
      <IconBadge
        icon={Trash2}
        className="w-12 h-12 bg-emerald-100/90 border border-emerald-300/70"
        iconClassName="text-landing-green"
      />
      <h3 className="mt-4 font-display text-lg font-bold text-landing-navy leading-snug">
        {t("landing.categories.garbage.title")}
      </h3>
      <p className="mt-1.5 text-sm text-landing-muted leading-relaxed">
        {t("landing.categories.garbage.desc")}
      </p>
    </Card>
  );

  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="py-10 sm:py-14 bg-gradient-to-b from-[#F4F9FD]/45 via-white to-[#F2F7FC]/75 scroll-mt-20"
    >
      <Container>
        <SectionHeading
          id="categories-heading"
          title={t("landing.categories.title")}
          subtitle={t("landing.categories.subtitle")}
          actionLabel={actionLabel}
          actionTo={actionTo}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {isStaff ? (
            <div>{potholesCard}</div>
          ) : (
            <Link
              to="/citizen/complaints/new?category=pothole"
              className="block rounded-landing-card focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-brand"
            >
              {potholesCard}
            </Link>
          )}

          {isStaff ? (
            <div>{garbageCard}</div>
          ) : (
            <Link
              to="/citizen/complaints/new?category=garbage"
              className="block rounded-landing-card focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-brand"
            >
              {garbageCard}
            </Link>
          )}

          <Card
            muted
            className="h-full flex flex-col justify-between bg-indigo-50/60 border-indigo-200/70"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <IconBadge
                  icon={Layers}
                  className="w-12 h-12 bg-indigo-100/80 border border-indigo-200/70"
                  iconClassName="text-indigo-700"
                />
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 backdrop-blur-sm text-slate-700 border border-slate-200/80 shadow-2xs">
                  {t("landing.categories.coming_soon_badge")}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-800 leading-snug">
                {t("landing.categories.coming_soon.title")}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {t("landing.categories.coming_soon.desc")}
              </p>
            </div>
          </Card>
        </div>
      </Container>
    </section>
  );
}
