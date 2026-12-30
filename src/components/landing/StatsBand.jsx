import React from "react";
import { useTranslation } from "react-i18next";
import { FileText, CheckCircle2, Clock, Star } from "lucide-react";
import { Container } from "./ui/Container";
import { StatItem } from "./ui/StatItem";

export function StatsBand({ stats }) {
  const { t, i18n } = useTranslation();

  // Hide cleanly with zero layout jump until threshold is met
  if (!stats?.visible) {
    return null;
  }

  const locale = i18n.language === "kn" ? "kn-IN" : "en-IN";
  const formatCount = (val) =>
    typeof val === "number" ? val.toLocaleString(locale) : t("landing.stats.na");

  const hasRating =
    typeof stats.avg_rating === "number" && typeof stats.rating_count === "number";

  const responseValue =
    typeof stats.avg_first_response_days === "number"
      ? t("landing.stats.days_value", { count: stats.avg_first_response_days })
      : t("landing.stats.na");

  return (
    <section aria-labelledby="stats-heading" className="pt-6 pb-2 bg-[#F4F9FD]/40">
      <Container>
        <h2 id="stats-heading" className="sr-only">
          {t("landing.stats.heading")}
        </h2>

        <div
          className={`bg-landing-band/85 backdrop-blur-md border border-white/90 ring-1 ring-landing-divider rounded-landing-card shadow-[0_8px_28px_rgba(15,42,92,0.06)] py-4 grid grid-cols-1 ${
            hasRating ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"
          } divide-y sm:divide-y-0 sm:divide-x divide-landing-divider`}
        >
          <StatItem
            icon={FileText}
            iconClassName="text-landing-brand"
            value={formatCount(stats.total_complaints)}
            label={t("landing.stats.filed")}
          />

          <StatItem
            icon={CheckCircle2}
            iconClassName="text-landing-green"
            value={formatCount(stats.resolved_complaints)}
            label={t("landing.stats.resolved")}
          />

          <StatItem
            icon={Clock}
            iconClassName="text-landing-navy"
            value={responseValue}
            label={t("landing.stats.avg_response")}
          />

          {hasRating && (
            <StatItem
              icon={Star}
              iconClassName="text-landing-star fill-landing-star"
              value={`${stats.avg_rating}/5`}
              label={t("landing.stats.satisfaction")}
            />
          )}
        </div>
      </Container>
    </section>
  );
}
