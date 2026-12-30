import React from "react";
import { useTranslation } from "react-i18next";
import { FileEdit, ShieldCheck, Send, BarChart3, CheckCircle2 } from "lucide-react";
import { Container } from "./ui/Container";
import { SectionHeading } from "./ui/SectionHeading";
import { StepItem } from "./ui/StepItem";

const STEPS = [
  {
    key: "report",
    number: 1,
    circleClassName: "bg-landing-step-blue",
    icon: FileEdit,
    iconClassName: "text-landing-step-blue",
  },
  {
    key: "check",
    number: 2,
    circleClassName: "bg-landing-step-green",
    icon: ShieldCheck,
    iconClassName: "text-landing-step-green",
  },
  {
    key: "notify",
    number: 3,
    circleClassName: "bg-landing-step-orange",
    icon: Send,
    iconClassName: "text-landing-step-orange",
  },
  {
    key: "track",
    number: 4,
    circleClassName: "bg-landing-step-purple",
    icon: BarChart3,
    iconClassName: "text-landing-step-purple",
  },
  {
    key: "resolve",
    number: 5,
    circleClassName: "bg-landing-step-emerald",
    icon: CheckCircle2,
    iconClassName: "text-landing-step-emerald",
  },
];

export function HowItWorksSection() {
  const { t } = useTranslation();

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="py-12 sm:py-16 bg-white/85 backdrop-blur-sm border-t border-slate-100 scroll-mt-20"
    >
      <Container>
        <SectionHeading
          id="how-it-works-heading"
          title={t("landing.how.title")}
          subtitle={t("landing.how.subtitle")}
        />

        <ol className="grid grid-cols-1 md:grid-cols-5 gap-2 md:gap-5">
          {STEPS.map((step, idx) => (
            <StepItem
              key={step.key}
              number={step.number}
              circleClassName={step.circleClassName}
              icon={step.icon}
              iconClassName={step.iconClassName}
              title={t(`landing.how.steps.${step.key}.title`)}
              description={t(`landing.how.steps.${step.key}.desc`)}
              isLast={idx === STEPS.length - 1}
            />
          ))}
        </ol>
      </Container>
    </section>
  );
}
