import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatIstDateTime } from "../../../utils/dateTime";
import {
  MapPin,
  Calendar,
  ArrowRight,
  Bell,
  Copy,
  Check,
  Wrench,
  Trash2,
  FileText,
  ThumbsUp,
  Timer,
} from "lucide-react";
import { Badge } from "../../../components/ui/Badge";

const STATUS_PROGRESS = {
  submitted: { pct: 20, barColor: "bg-primary-container", boxColor: "bg-blue-50/70 border-blue-200/70", trackColor: "bg-blue-100", textColor: "text-primary" },
  under_review: { pct: 45, barColor: "bg-primary-container", boxColor: "bg-blue-50/70 border-blue-200/70", trackColor: "bg-blue-100", textColor: "text-primary" },
  in_progress: { pct: 70, barColor: "bg-amber-500", boxColor: "bg-amber-50/70 border-amber-200/70", trackColor: "bg-amber-100", textColor: "text-amber-800" },
  reopened: { pct: 50, barColor: "bg-amber-500", boxColor: "bg-amber-50/70 border-amber-200/70", trackColor: "bg-amber-100", textColor: "text-amber-800" },
  resolved: { pct: 100, barColor: "bg-telemetry-success", boxColor: "bg-emerald-50/70 border-emerald-200/70", trackColor: "bg-emerald-100", textColor: "text-emerald-800" },
  closed: { pct: 100, barColor: "bg-telemetry-success", boxColor: "bg-emerald-50/70 border-emerald-200/70", trackColor: "bg-emerald-100", textColor: "text-emerald-800" },
  rejected: { pct: 100, barColor: "bg-red-500", boxColor: "bg-red-50/70 border-red-200/70", trackColor: "bg-red-100", textColor: "text-red-800" },
};

export function ComplaintCard({ complaint }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const formattedDate = formatIstDateTime(complaint.created_at);

  const handleCopyId = () => {
    if (!navigator.clipboard || !complaint.tracking_id) return;
    navigator.clipboard.writeText(complaint.tracking_id).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const isRoads = complaint.category === "pothole";
  const isWaste = complaint.category === "garbage";
  const CategoryIcon = isRoads ? Wrench : isWaste ? Trash2 : FileText;

  const categoryChipStyle = isRoads
    ? "bg-amber-50 text-amber-800 border-amber-200"
    : isWaste
    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
    : "bg-blue-50 text-blue-800 border-blue-200";

  const progress = STATUS_PROGRESS[complaint.status] || STATUS_PROGRESS.submitted;
  const photoUrl = complaint.public_photo_url || complaint.photo_url || complaint.before_photo_url;
  const upvotes = complaint.upvotes ?? complaint.upvote_count ?? 0;

  return (
    <div className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-6 shadow-[0_10px_32px_rgba(15,42,92,0.06)] hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(15,42,92,0.10)] transition-all flex flex-col justify-between relative overflow-hidden">
      {/* Unread Update Ribbon */}
      {complaint.has_unread_update && (
        <div className="absolute top-0 right-0 bg-landing-green text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl shadow-sm flex items-center gap-1 animate-pulse">
          <Bell className="w-3 h-3" />
          <span>{t("citizen.dashboard.new_update", "NEW UPDATE")}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Header Meta */}
        <div className="flex items-start justify-between gap-2.5 flex-wrap pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-display font-bold uppercase tracking-wider ${categoryChipStyle}`}
            >
              <CategoryIcon className="w-3.5 h-3.5" />
              <span>{t(`categories.${complaint.category}`, complaint.category)}</span>
            </span>

            <button
              type="button"
              onClick={handleCopyId}
              title="Copy Tracking ID"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-xs transition-colors ${
                copied
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-surface-base border-border-grid hover:bg-slate-100 text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span>{copied ? "Copied!" : complaint.tracking_id}</span>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <Badge variant={complaint.status}>
            {t(`status.${complaint.status}`, complaint.status)}
          </Badge>
        </div>

        {/* Title & Location */}
        <div>
          <h4 className="text-lg font-display font-bold text-on-surface tracking-tight leading-snug capitalize">
            {complaint.locality || t(`categories.${complaint.category}`, complaint.category)}
          </h4>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted mt-1 font-medium">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {complaint.locality || "Mysuru"} • Pincode {complaint.pincode}
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{formattedDate}</span>
            </span>
          </div>
        </div>

        {/* Visual Status / SLA Progress Bar */}
        <div className={`p-3 rounded-xl border flex flex-col gap-1.5 ${progress.boxColor}`}>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className={`font-semibold flex items-center gap-1.5 ${progress.textColor}`}>
              <Timer className="w-3.5 h-3.5" />
              <span>{t(`status.${complaint.status}`, complaint.status)}</span>
            </span>
            <span className="text-text-muted font-medium">
              {complaint.department_code || "MCC"}
            </span>
          </div>
          <div className={`w-full rounded-full h-2 overflow-hidden ${progress.trackColor}`}>
            <div
              className={`h-full rounded-full transition-all duration-300 ${progress.barColor}`}
              style={{ width: `${progress.pct}%` }}
            />
          </div>
        </div>

        {complaint.description && (
          <p className="text-sm text-text-muted leading-relaxed line-clamp-2">
            {complaint.description}
          </p>
        )}
      </div>

      {/* Footer / Thumbnail / Actions */}
      <div className="mt-5 pt-4 border-t border-border-grid/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {photoUrl ? (
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-border-grid bg-surface-base">
              <img
                src={photoUrl}
                alt={complaint.tracking_id}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-xl shrink-0 border border-border-grid bg-surface-base flex items-center justify-center text-text-muted">
              <CategoryIcon className="w-5 h-5" />
            </div>
          )}

          <div className="space-y-0.5 min-w-0">
            <div className="font-mono text-[11px] text-text-muted uppercase truncate">
              {complaint.department_code || "MCC DIVISION"}
            </div>
            {upvotes > 0 && (
              <div className="flex items-center gap-1 text-xs font-semibold text-primary">
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>{upvotes} Support</span>
              </div>
            )}
          </div>
        </div>

        <Link
          to={`/citizen/complaints/${complaint.tracking_id}`}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-landing-navy hover:bg-landing-navy-hover text-white text-xs font-display font-semibold transition-colors shadow-xs self-end sm:self-center shrink-0"
        >
          <span>{t("citizen.dashboard.view_complaint_btn", "View Complaint")}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
