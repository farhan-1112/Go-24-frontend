import React from "react";
import { useTranslation } from "react-i18next";
import { Camera, Hash, Mail, CheckCircle2, MapPin } from "lucide-react";
import { Container } from "./ui/Container";

const TRUST_ITEMS = [
  { key: "photo_location", icon: Camera },
  { key: "tracking_id", icon: Hash },
  { key: "email_updates", icon: Mail },
  { key: "tracked_resolution", icon: CheckCircle2 },
  { key: "mysuru_area", icon: MapPin },
];

export function TrustStrip() {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t("landing.trust.aria_label")}
      className="relative z-20 pt-5 sm:pt-7 pb-4 bg-gradient-to-b from-[#F4F9FD]/55 to-white"
    >
      <Container>
        <div className="rounded-2xl bg-white/85 backdrop-blur-xl border border-white/95 ring-1 ring-slate-200/70 shadow-[0_12px_36px_rgba(15,42,92,0.08)] overflow-hidden">
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x divide-slate-200/70">
            {TRUST_ITEMS.map(({ key, icon: Icon }) => (
              <li
                key={key}
                className="flex items-center gap-3 min-w-0 px-4 py-3.5 sm:py-4 hover:bg-white/60 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-landing-green/30 bg-landing-green/10 text-landing-green shrink-0"
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-semibold text-landing-navy leading-snug">
                  {t(`landing.trust.${key}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
