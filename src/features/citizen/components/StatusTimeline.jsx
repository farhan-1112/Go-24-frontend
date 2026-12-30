import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, XCircle, RotateCcw } from "lucide-react";
import { formatIstDateTime } from "../../../utils/dateTime";

const CANONICAL_MILESTONES = [
  {
    key: "submitted",
    titleKey: "citizen.timeline.submitted_title",
    defaultTitle: "Grievance Submitted",
    descKey: "citizen.timeline.submitted_desc",
    defaultDesc: "Complaint filed by citizen",
  },
  {
    key: "under_review",
    titleKey: "citizen.timeline.under_review_title",
    defaultTitle: "Under Review",
    descKey: "citizen.timeline.under_review_desc",
    defaultDesc: "Verification and assignment to field team",
  },
  {
    key: "in_progress",
    titleKey: "citizen.timeline.in_progress_title",
    defaultTitle: "In Progress",
    descKey: "citizen.timeline.in_progress_desc",
    defaultDesc: "Field work and resolution underway",
  },
  {
    key: "resolved",
    titleKey: "citizen.timeline.resolved_title",
    defaultTitle: "Resolved",
    descKey: "citizen.timeline.resolved_desc",
    defaultDesc: "Issue fixed and resolution proof will be uploaded",
  },
];

const EXTRA_STAGE_META = {
  reopened: {
    defaultTitle: "Reopened",
    defaultDesc: "Citizen requested further inspection",
    icon: RotateCcw,
    badgeBg: "bg-amber-500 text-white",
    cardClass: "bg-amber-50/70 border-amber-200/80",
  },
  rejected: {
    defaultTitle: "Rejected",
    defaultDesc: "Closed with officer justification",
    icon: XCircle,
    badgeBg: "bg-rose-500 text-white",
    cardClass: "bg-rose-50/70 border-rose-200/80",
  },
  closed: {
    defaultTitle: "Closed",
    defaultDesc: "Citizen feedback recorded & grievance closed",
    icon: CheckCircle2,
    badgeBg: "bg-emerald-600 text-white",
    cardClass: "bg-emerald-50/75 border-emerald-200/80",
  },
};

export function StatusTimeline({ statusHistory = [], currentStatus }) {
  const { t } = useTranslation();

  // Map latest history entry per status key so timestamps & notes match backend telemetry
  const entryByStatus = {};
  for (const item of statusHistory) {
    const key = item.to || item.status;
    if (key) {
      entryByStatus[key] = item;
    }
  }

  const activeStatus =
    currentStatus ||
    (statusHistory.length > 0
      ? statusHistory[statusHistory.length - 1].to || statusHistory[statusHistory.length - 1].status
      : "submitted");

  const stageOrder = ["submitted", "under_review", "in_progress", "resolved"];
  const activeRank = stageOrder.indexOf(activeStatus);

  // Build progressive 4-stage steps plus any terminal/special statuses (reopened, rejected, closed)
  const steps = CANONICAL_MILESTONES.map((stage, idx) => {
    const entry = entryByStatus[stage.key];
    const completed =
      Boolean(entry) ||
      activeStatus === "closed" ||
      (activeRank >= 0 && idx <= activeRank);
    const isCurrent =
      stage.key === activeStatus ||
      (idx === 0 && !stageOrder.includes(activeStatus) && activeStatus !== "closed" && activeStatus !== "rejected" && Boolean(entry));

    return {
      ...stage,
      title: t(stage.titleKey, stage.defaultTitle),
      description: entry?.note || t(stage.descKey, stage.defaultDesc),
      at: entry?.at || null,
      completed,
      isCurrent,
      special: null,
    };
  });

  for (const extraKey of ["reopened", "rejected", "closed"]) {
    if (entryByStatus[extraKey] || activeStatus === extraKey) {
      const entry = entryByStatus[extraKey];
      const meta = EXTRA_STAGE_META[extraKey];
      steps.push({
        key: extraKey,
        title: t(`status.${extraKey}`, meta.defaultTitle),
        description: entry?.note || meta.defaultDesc,
        at: entry?.at || null,
        completed: true,
        isCurrent: activeStatus === extraKey,
        special: meta,
      });
    }
  }

  return (
    <div className="relative pl-9 space-y-3.5 before:absolute before:left-[13px] before:top-4 before:bottom-4 before:w-[2px] before:bg-slate-200">
      {steps.map((step) => {
        const SpecialIcon = step.special?.icon;
        const dateStr = step.at ? formatIstDateTime(step.at) : "";

        return (
          <div
            key={step.key}
            className={`relative rounded-2xl px-3.5 py-2.5 transition-all ${
              step.isCurrent
                ? step.special?.cardClass || "bg-emerald-50/75 border border-emerald-200/85 shadow-2xs"
                : step.completed
                ? "bg-emerald-50/40 border border-emerald-100/80"
                : "border border-transparent"
            }`}
          >
            {/* Left Milestone Node */}
            {step.completed ? (
              <div
                className={`absolute -left-[35px] top-3 w-7 h-7 rounded-full flex items-center justify-center ring-4 ring-white shadow-2xs ${
                  step.special ? step.special.badgeBg : "bg-emerald-500 text-white"
                }`}
              >
                {SpecialIcon ? (
                  <SpecialIcon className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </div>
            ) : (
              <div className="absolute -left-[31px] top-3.5 w-5 h-5 rounded-full bg-white border-2 border-slate-300 ring-4 ring-white flex items-center justify-center">
                <Clock className="w-2.5 h-2.5 text-slate-300" />
              </div>
            )}

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className={`font-display text-sm font-bold leading-snug ${
                    step.completed ? "text-landing-navy" : "text-slate-700"
                  }`}
                >
                  {step.title}
                </div>
                <p
                  className={`text-xs mt-0.5 leading-relaxed ${
                    step.completed ? "text-slate-600" : "text-slate-500"
                  }`}
                >
                  {step.description}
                </p>
              </div>
              {dateStr && (
                <span className="font-mono text-[11px] font-medium text-slate-600 shrink-0 pt-0.5">
                  {dateStr}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
