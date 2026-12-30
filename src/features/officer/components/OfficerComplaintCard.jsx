import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  MapPin,
  Calendar,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { formatIstDate, parseUtcDate } from "../../../utils/dateTime";

export function OfficerComplaintCard({ complaint }) {
  const { t } = useTranslation();

  const isOverdue = () => {
    if (
      complaint.status === "resolved" ||
      complaint.status === "rejected" ||
      complaint.status === "closed"
    ) {
      return false;
    }
    const created = parseUtcDate(complaint.created_at);
    if (!created) return false;
    const now = new Date();
    const diffDays = (now - created) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
  };

  const overdue = isOverdue();
  const isResolved = complaint.status === "resolved" || complaint.status === "closed";

  const cardAccentClass = overdue
    ? "border-amber-300"
    : isResolved
    ? "border-emerald-200"
    : "border-slate-200/85";

  const visibleFlags = Array.isArray(complaint.flags) ? complaint.flags.slice(0, 2) : [];
  const hiddenFlagCount = Array.isArray(complaint.flags) ? Math.max(0, complaint.flags.length - 2) : 0;

  return (
    <div
      className={`glass-panel h-full bg-white/92 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between shadow-[0_6px_20px_rgba(15,42,92,0.04)] hover:border-blue-300/80 hover:shadow-[0_12px_28px_rgba(15,42,92,0.08)] transition-all ${cardAccentClass}`}
    >
      <div>
        {/* Top Header: Tracking ID, Status & SLA Alert Pills */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center flex-wrap gap-1.5 min-w-0">
            <span className="font-mono font-bold text-xs text-blue-900 bg-blue-50/95 px-2.5 py-0.5 rounded-full border border-blue-200/90">
              {complaint.tracking_id}
            </span>
            <Badge variant={complaint.status}>
              {t(`status.${complaint.status}`, complaint.status)}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {complaint.category_mismatch && (
              <span
                className="inline-flex items-center text-[10px] font-bold text-amber-900 bg-amber-100/95 border border-amber-300 px-2 py-0.5 rounded-full"
                title="AI vision detected a different category than reported by citizen"
              >
                <AlertTriangle className="w-2.5 h-2.5 mr-1 text-amber-600" />
                Mismatch
              </span>
            )}

            {overdue && (
              <span className="inline-flex items-center text-[10px] font-bold text-amber-900 bg-amber-50/95 px-2 py-0.5 rounded-full border border-amber-300">
                <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
                {t("officer.card.overdue", "Overdue (>7d)")}
              </span>
            )}
          </div>
        </div>

        {/* Category, Photo Thumbnail & Location */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="min-w-0 flex-1">
            <h4 className="font-display text-[15px] font-bold text-landing-navy capitalize mb-1.5 leading-snug">
              {t(`categories.${complaint.category}`, complaint.category)}
            </h4>

            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {complaint.locality || "Mysuru"}{" "}
                  {complaint.pincode ? `(${complaint.pincode})` : ""}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{formatIstDate(complaint.created_at)}</span>
              </div>
            </div>
          </div>

          {complaint.public_photo_url && (
            <img
              src={complaint.public_photo_url}
              alt={`${complaint.tracking_id} evidence`}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="w-16 h-16 rounded-xl object-cover border border-slate-200/90 bg-slate-100 shrink-0 shadow-2xs"
            />
          )}
        </div>

        {/* Evidence, Severity & Trust Badges */}
        <div className="flex flex-wrap gap-1.5 items-center pt-3 border-t border-slate-200/70">
          {complaint.severity && (
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                complaint.severity === "high"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : complaint.severity === "medium"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : complaint.severity === "low"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100/90 text-slate-600 border-slate-200"
              }`}
            >
              {t(`officer.severity.${complaint.severity}`, complaint.severity)}
            </span>
          )}

          {Boolean(complaint.upvotes && complaint.upvotes > 0) && (
            <span className="inline-flex items-center text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
              ▲ {complaint.upvotes}
            </span>
          )}

          <Badge variant={complaint.trust_band || "medium"} size="sm">
            {complaint.trust_band === "high" ? (
              <ShieldCheck className="w-3 h-3 mr-1" />
            ) : (
              <ShieldAlert className="w-3 h-3 mr-1" />
            )}
            {t(`officer.trust.${complaint.trust_band || "medium"}`, complaint.trust_band || "Medium")}{" "}
            {complaint.trust_score !== null ? `(${complaint.trust_score}%)` : ""}
          </Badge>

          {visibleFlags.map((flag) => (
            <span
              key={flag}
              className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200"
            >
              {flag}
            </span>
          ))}
          {hiddenFlagCount > 0 && (
            <span
              className="text-[10px] font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full border border-slate-200"
              title={complaint.flags.join(", ")}
            >
              +{hiddenFlagCount} more
            </span>
          )}
        </div>
      </div>

      {/* Footer Link */}
      <div className="mt-3.5 pt-2.5 border-t border-slate-200/60 flex justify-end">
        <Link
          to={`/officer/complaints/${complaint.tracking_id}`}
          className="inline-flex items-center text-xs font-display font-bold text-blue-700 hover:text-landing-navy transition-colors"
        >
          <span>{t("officer.card.review_action", "Review & Take Action")}</span>
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Link>
      </div>
    </div>
  );
}
