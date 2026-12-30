import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  MapPin,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Star,
  RotateCcw,
  CheckCircle2,
  Image as ImageIcon,
  Copy,
  Check,
  MessageSquare,
  Calendar,
  Target,
  Maximize2,
  Construction,
  Trash2,
  Clock,
  BarChart3,
  Building2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { StatusTimeline } from "../components/StatusTimeline";
import { CitizenMessageThread } from "../components/CitizenMessageThread";
import { FeedbackModal } from "../components/FeedbackModal";
import { ReopenModal } from "../components/ReopenModal";
import MapView from "../../../components/maps/MapView";
import { buildOsmUrl, extractLatLng } from "../../../components/maps/geoUtils";
import { citizenApi } from "../api/citizenApi";
import { formatIstDateTime } from "../../../utils/dateTime";

const STATUS_PCT = {
  submitted: 28,
  under_review: 50,
  in_progress: 75,
  reopened: 55,
  resolved: 100,
  closed: 100,
  rejected: 100,
};

const HERO_STATUS_PILL = {
  submitted: "bg-emerald-100 text-emerald-800 border-emerald-200",
  under_review: "bg-sky-100 text-sky-800 border-sky-200",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200",
  reopened: "bg-orange-100 text-orange-800 border-orange-200",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  rejected: "bg-rose-100 text-rose-800 border-rose-200",
};

function getDivisionMeta(complaint, t) {
  const dept = (complaint.department_code || "").toUpperCase();
  if (complaint.category === "garbage" || dept === "SANITATION") {
    return {
      name: t("citizen.categories.garbage_dept", "Sanitation & Solid Waste"),
      code: "SEC-DIV-SWM",
    };
  }
  if (complaint.category === "pothole" || dept === "ROADS") {
    return {
      name: t("citizen.categories.pothole_dept", "Roads & Infrastructure"),
      code: "SEC-DIV-ROADS",
    };
  }
  return {
    name: complaint.department_code || "Mysuru City Corporation",
    code: dept ? `SEC-DIV-${dept}` : "MCC-CENTRAL",
  };
}

export function CitizenTrackingPage() {
  const { trackingId } = useParams();
  const { t } = useTranslation();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [beforePhotoError, setBeforePhotoError] = useState(false);
  const [afterPhotoError, setAfterPhotoError] = useState(false);
  const [showMapPreview, setShowMapPreview] = useState(false);

  // Modals
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);

  const fetchDetail = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const data = await citizenApi.getComplaintDetail(trackingId);
        setComplaint(data);
        setBeforePhotoError(false);
        setAfterPhotoError(false);
      } catch (err) {
        console.error("Failed to load complaint detail:", err);
        if (!isBackground) {
          setError(
            err?.response?.data?.message || err?.message || "Failed to load grievance details"
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [trackingId]
  );

  useEffect(() => {
    if (trackingId) {
      fetchDetail();
    }
  }, [trackingId, fetchDetail]);

  // Polling every 20 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden && trackingId) {
        fetchDetail(true);
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [trackingId, fetchDetail]);

  const handleFeedbackSubmitted = async ({ rating, comment }) => {
    await citizenApi.submitFeedback(trackingId, { rating, comment });
    await fetchDetail();
  };

  const handleReopenSubmitted = async ({ reason }) => {
    await citizenApi.reopenComplaint(trackingId, { reason });
    await fetchDetail();
  };

  const handleCopyId = () => {
    if (!navigator.clipboard || !complaint?.tracking_id) return;
    navigator.clipboard.writeText(complaint.tracking_id).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)] py-20 px-4">
        <div className="max-w-md mx-auto glass-panel rounded-3xl border border-white/95 shadow-[0_14px_40px_rgba(15,42,92,0.06)] p-8 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-primary-container animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">
            {t("common.loading", "Loading grievance details...")}
          </p>
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)] py-16 px-4">
        <div className="max-w-xl mx-auto glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_18px_46px_rgba(15,42,92,0.08)] p-7 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="font-display text-lg font-bold text-landing-navy">
            {t("citizen.tracking.error_title", "Unable to Load Grievance")}
          </h2>
          <p className="text-xs text-slate-600">
            {error ||
              t(
                "citizen.tracking.error_desc",
                "This report could not be found or you do not have permission to view it."
              )}
          </p>
          <div className="pt-2">
            <Link
              to="/citizen/dashboard"
              className="inline-flex items-center px-5 py-2.5 bg-primary-container hover:bg-primary text-white text-xs font-display font-semibold rounded-xl shadow-sm transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              {t("citizen.tracking.back_dashboard", "Return to Dashboard")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isResolved = complaint.status === "resolved";
  const hasFeedback = Boolean(complaint.feedback);
  const pinCoords = extractLatLng(complaint.location);
  const mapsUrl = pinCoords ? buildOsmUrl(pinCoords.lat, pinCoords.lng) : null;
  const beforePhotoUrl = complaint.public_photo_url || complaint.evidence?.photo_url;
  const progressPct = STATUS_PCT[complaint.status] || 28;
  const localityText = complaint.locality || complaint.location?.locality || "Mysuru";
  const pincodeText = complaint.pincode || complaint.location?.pincode || "";
  const isGarbage = complaint.category === "garbage";
  const CategoryGlyph = isGarbage ? Trash2 : Construction;
  const heroStatusClass = HERO_STATUS_PILL[complaint.status] || HERO_STATUS_PILL.submitted;
  const division = getDivisionMeta(complaint, t);
  const createdDateStr = formatIstDateTime(complaint.created_at);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)]">
      {/* Subtle Ambient Frosted Background Glows */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-40 -right-24 w-96 h-96 rounded-full bg-emerald-200/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-10 left-1/3 w-80 h-80 rounded-full bg-blue-100/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full py-5 sm:py-7 px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Breadcrumbs & Refresh Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Link
              to="/citizen/dashboard"
              className="inline-flex items-center gap-1.5 text-landing-navy hover:text-primary font-display font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t("citizen.tracking.back_dashboard", "Back to Grievances")}</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="text-landing-navy font-display font-semibold">
              {t("citizen.tracking.page_breadcrumb", "Grievance Details")}
            </span>
          </nav>

          <button
            type="button"
            onClick={() => fetchDetail(true)}
            disabled={refreshing}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md hover:bg-white border border-slate-200/90 text-slate-700 text-xs font-display font-semibold shadow-2xs transition-all disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-blue-600" : ""}`}
            />
            <span>{t("common.refresh", "Refresh")}</span>
          </button>
        </div>

        {/* ROW 1: Deep Navy-to-Royal-Blue Hero Banner with Frosted SLA Tiles */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] p-5 sm:p-7 shadow-[0_20px_48px_rgba(11,43,102,0.22)] border border-white/20">
          {/* Decorative Ambient Emerald / Cyan Wave Accents */}
          <div
            className="pointer-events-none absolute -bottom-16 -left-10 w-64 h-36 rounded-full bg-emerald-400/25 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-14 -right-8 w-72 h-36 rounded-full bg-emerald-400/20 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            {/* Left Category Icon Tile, Title, ID & Status */}
            <div className="flex items-start gap-4 sm:gap-5 min-w-0">
              <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-emerald-500/25 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shrink-0 shadow-inner">
                <CategoryGlyph className="w-8 h-8" />
              </div>

              <div className="space-y-1.5 min-w-0">
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight capitalize leading-tight">
                  {t(`categories.${complaint.category}`, complaint.category)}
                </h1>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-100/95 font-mono">
                  <span>
                    {t("citizen.tracking.grievance_id_label", "Grievance ID:")}{" "}
                    <strong className="font-bold text-white">{complaint.tracking_id}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title="Copy Docket ID"
                    className="p-1 rounded-md hover:bg-white/15 text-blue-100 hover:text-white transition-colors"
                  >
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="pt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-display font-bold capitalize shadow-xs ${heroStatusClass}`}
                  >
                    {complaint.status === "submitted" ||
                    complaint.status === "resolved" ||
                    complaint.status === "closed" ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>{t(`status.${complaint.status}`, complaint.status)}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right 3 Frosted Glass Telemetry Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:w-auto shrink-0">
              {/* Tile 1: Submitted On */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3.5 border border-white/80 shadow-md flex items-center gap-3 min-w-[210px]">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    {t("citizen.tracking.submitted_on", "Submitted On")}
                  </span>
                  <span className="font-display text-sm font-bold text-landing-navy whitespace-nowrap block">
                    {createdDateStr}
                  </span>
                </div>
              </div>

              {/* Tile 2: Target SLA */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3.5 border border-white/80 shadow-md flex items-center gap-3 min-w-[165px]">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">Target SLA</span>
                  <span className="font-display text-base font-bold text-emerald-600 whitespace-nowrap block">
                    24 – 48 hrs
                  </span>
                </div>
              </div>

              {/* Tile 3: SLA Progress */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3.5 border border-white/80 shadow-md flex items-center gap-3 min-w-[165px]">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    SLA Progress
                  </span>
                  <span className="font-display text-base font-bold text-landing-navy block leading-tight">
                    {progressPct}%
                  </span>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        complaint.status === "rejected" ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Conditional Resolution Action Banner (when status === "resolved" and awaiting feedback) */}
        {isResolved && !hasFeedback && (
          <div className="glass-panel rounded-3xl border-2 border-emerald-300/90 bg-emerald-50/75 p-5 sm:p-6 shadow-[0_12px_32px_rgba(16,185,129,0.12)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-emerald-900 font-display font-bold text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>
                  {t(
                    "citizen.tracking.resolved_banner_title",
                    "Ward Officer Marked This As Resolved"
                  )}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-800 max-w-xl">
                {t(
                  "citizen.tracking.resolved_banner_desc",
                  "Please verify the resolution photo proof below. Rate the repair to formally close this grievance, or reopen it if work is incomplete."
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
              <Button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 text-white font-display font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs"
              >
                <Star className="w-3.5 h-3.5 mr-1.5 fill-white text-white" />
                {t("citizen.tracking.rate_resolution_btn", "Rate & Close")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReopenOpen(true)}
                className="flex-1 sm:flex-none text-xs font-display border-orange-300 text-orange-700 hover:bg-orange-50 px-4 py-2.5 rounded-xl bg-white/80"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                {t("citizen.tracking.not_fixed_reopen_btn", "Not Fixed, Reopen")}
              </Button>
            </div>
          </div>
        )}

        {/* ROW 2: Citizen Description (Left 7 cols) & Location (Right 5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Citizen Description */}
          <section className="lg:col-span-7 glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,42,92,0.06)] flex flex-col justify-between space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h2 className="font-display font-bold text-base text-landing-navy">
                {t("citizen.tracking.description_heading", "Citizen Description")}
              </h2>
            </div>

            <div className="bg-slate-50/85 border border-slate-200/80 rounded-2xl px-4 py-3 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {complaint.description ||
                t("citizen.tracking.no_description", "No additional written description provided.")}
            </div>
          </section>

          {/* Location Card */}
          <section className="lg:col-span-5 glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,42,92,0.06)] relative overflow-hidden flex flex-col justify-between">
            <div
              className="pointer-events-none -bottom-10 -right-10 absolute w-40 h-40 rounded-full bg-emerald-100/60 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-base text-landing-navy">
                    {t("citizen.tracking.location_heading", "Location")}
                  </h2>
                  <p className="text-sm font-medium text-slate-800 mt-0.5 truncate">
                    {localityText}
                    {pincodeText ? ` (${pincodeText})` : ""}
                  </p>
                  <p className="text-xs text-slate-500">Mysuru</p>
                </div>
              </div>

              {pinCoords && (
                <button
                  type="button"
                  onClick={() => setShowMapPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200/90 text-xs font-display font-semibold text-landing-navy shadow-2xs transition-colors shrink-0"
                >
                  <span>
                    {showMapPreview
                      ? t("citizen.tracking.hide_map", "Hide Map")
                      : t("citizen.tracking.view_on_map", "View on Map")}
                  </span>
                  {showMapPreview ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
              )}
            </div>

            {showMapPreview && pinCoords && (
              <div className="relative z-10 mt-4 pt-4 border-t border-slate-200/75 space-y-2.5">
                <div className="rounded-2xl overflow-hidden border border-slate-200/85">
                  <MapView
                    lat={pinCoords.lat}
                    lng={pinCoords.lng}
                    height={190}
                    showExternalLink={false}
                  />
                </div>
                {mapsUrl && (
                  <div className="flex justify-end">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-display font-semibold text-blue-700 hover:underline"
                    >
                      <span>{t("common.open_openstreetmap", "View on OpenStreetMap")}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* ROW 3: Grievance Timeline (Left 5 cols) & Evidence & Verification (Right 7 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Card A: Grievance Timeline */}
          <section className="lg:col-span-5 glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-5">
            <div className="flex items-center gap-3 pb-3.5 border-b border-slate-200/70">
              <div className="w-10 h-10 rounded-xl bg-blue-50/90 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-landing-navy leading-tight">
                  {t("citizen.tracking.timeline_card_title", "Grievance Timeline")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    "citizen.tracking.timeline_subtitle",
                    "Real-time telemetry and statutory chain of custody logs"
                  )}
                </p>
              </div>
            </div>

            <StatusTimeline
              statusHistory={complaint.status_history || []}
              currentStatus={complaint.status}
            />
          </section>

          {/* Card B: Evidence & Verification */}
          <section className="lg:col-span-7 glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-5 flex flex-col">
            <div className="flex items-center gap-3 pb-3.5 border-b border-slate-200/70">
              <div className="w-10 h-10 rounded-xl bg-blue-50/90 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-landing-navy leading-tight">
                  {t("citizen.tracking.evidence_card_title", "Evidence & Verification")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    "citizen.tracking.photos_subtitle",
                    "Side-by-side comparison: Initial submission vs. MCC resolution proof"
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              {/* Original Defect Photo Frame */}
              <div className="rounded-2xl border border-slate-200/90 bg-white/85 overflow-hidden flex flex-col shadow-2xs">
                <div className="px-4 py-2.5 bg-slate-100/85 border-b border-slate-200/80">
                  <span className="font-display text-xs font-bold text-landing-navy">
                    {t("citizen.tracking.original_photo", "Original Defect Photo")}
                  </span>
                </div>

                {beforePhotoUrl && !beforePhotoError ? (
                  <div className="p-2.5 bg-white/80 flex-1 flex">
                    <a
                      href={beforePhotoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative w-full min-h-[210px] rounded-xl overflow-hidden block group bg-slate-100 border border-slate-200/60"
                    >
                      <img
                        src={beforePhotoUrl}
                        alt="Original civic defect"
                        onError={() => setBeforePhotoError(true)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-slate-900/70 backdrop-blur-sm text-white flex items-center justify-center border border-white/20 shadow-sm group-hover:bg-slate-900/90 transition-colors"
                        aria-label="Open full-resolution defect photo"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </a>
                  </div>
                ) : (
                  <div className="min-h-[225px] flex-1 flex flex-col items-center justify-center text-xs text-slate-500 p-4 text-center bg-slate-50/50">
                    <ImageIcon className="w-8 h-8 text-slate-300 mb-2" />
                    <span>{t("citizen.tracking.no_photo", "No preview available")}</span>
                  </div>
                )}
              </div>

              {/* Resolution Proof Photo Frame */}
              <div className="rounded-2xl border border-blue-200/90 bg-white/85 overflow-hidden flex flex-col shadow-2xs">
                <div className="px-4 py-2.5 bg-[#0B66C3] text-white flex items-center justify-between">
                  <span className="font-display text-xs font-bold">
                    {t("citizen.tracking.after_photo", "Resolution Proof Photo")}
                  </span>
                  {complaint.after_photo_url && (
                    <a
                      href={complaint.after_photo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open full resolution proof"
                      className="text-white/90 hover:text-white transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {complaint.after_photo_url && !afterPhotoError ? (
                  <div className="p-2.5 bg-white/80 flex-1 flex">
                    <a
                      href={complaint.after_photo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative w-full min-h-[210px] rounded-xl overflow-hidden block group bg-slate-100 border border-emerald-200/70"
                    >
                      <img
                        src={complaint.after_photo_url}
                        alt="Resolution proof"
                        onError={() => setAfterPhotoError(true)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-slate-900/70 backdrop-blur-sm text-white flex items-center justify-center border border-white/20 shadow-sm group-hover:bg-slate-900/90 transition-colors"
                        aria-label="Open full-resolution proof photo"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </a>
                  </div>
                ) : (
                  <div className="min-h-[225px] flex-1 flex flex-col items-center justify-center text-xs text-slate-600 p-6 text-center bg-white/60">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100/90 border border-slate-200/70 flex items-center justify-center mb-3">
                      <ShieldCheck className="w-5 h-5 text-slate-400" />
                    </div>
                    <span className="leading-relaxed max-w-[230px]">
                      {t(
                        "citizen.tracking.after_photo_pending",
                        "Resolution proof photo will be uploaded by the municipal officer upon job completion."
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* ROW 4: Three Equal Bottom Glass Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* Card 1: Assigned MCC Division */}
          <section className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 shadow-[0_12px_36px_rgba(15,42,92,0.06)] flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <h3 className="font-display font-bold text-sm sm:text-base text-landing-navy">
                {t("citizen.new.assigned_division", "Assigned MCC Division")}
              </h3>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-sm font-medium text-slate-700">{division.name}</span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 font-mono text-[11px] font-bold shrink-0">
                {division.code}
              </span>
            </div>
          </section>

          {/* Card 2: Jurisdiction Verification */}
          <section className="rounded-3xl bg-emerald-50/80 backdrop-blur-md border border-emerald-200/90 p-5 shadow-[0_12px_36px_rgba(16,185,129,0.08)] flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-100/90 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="font-display font-bold text-sm sm:text-base text-landing-navy">
                  {t("citizen.tracking.jurisdiction_title", "Jurisdiction Verification")}
                </h3>
                <p className="text-xs font-semibold text-emerald-800 leading-snug">
                  {t(
                    "citizen.form.location_inside_mysuru",
                    "Location Confirmed Inside MCC Statutory Jurisdiction"
                  )}
                </p>
                {pinCoords && (
                  <p className="font-mono text-xs text-emerald-700">
                    {pinCoords.lat.toFixed(4)} , {pinCoords.lng.toFixed(4)}
                  </p>
                )}
              </div>
            </div>

            <div className="w-7 h-7 rounded-full bg-white/90 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs">
              <Check className="w-4 h-4" />
            </div>
          </section>

          {/* Card 3: Citizen Verification & Feedback */}
          <section className="rounded-3xl bg-amber-50/75 backdrop-blur-md border border-amber-200/90 p-5 shadow-[0_12px_36px_rgba(245,158,11,0.08)] flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100/90 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4" />
              </div>
              <h3 className="font-display font-bold text-sm sm:text-base text-landing-navy">
                {t("citizen.tracking.feedback_card_title", "Citizen Verification & Feedback")}
              </h3>
            </div>

            {complaint.feedback ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-white/85 px-3 py-2 rounded-xl border border-amber-200/70">
                  <span className="text-[11px] font-bold text-landing-navy uppercase tracking-wide">
                    {t("citizen.tracking.your_feedback", "Citizen Feedback Submitted")}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= complaint.feedback.rating ? "fill-amber-400" : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {complaint.feedback.comment && (
                  <p className="text-xs text-slate-700 italic bg-white/85 px-3 py-2 rounded-xl border border-amber-200/70">
                    &ldquo;{complaint.feedback.comment}&rdquo;
                  </p>
                )}
              </div>
            ) : isResolved ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  onClick={() => setFeedbackOpen(true)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-semibold text-xs rounded-xl"
                >
                  <Star className="w-3.5 h-3.5 mr-1.5 fill-white text-white" />
                  {t("citizen.tracking.rate_resolution_btn", "Rate & Close")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReopenOpen(true)}
                  className="flex-1 text-xs font-display border-orange-300 text-orange-700 hover:bg-orange-50 rounded-xl bg-white/85"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  {t("citizen.tracking.not_fixed_reopen_btn", "Not Fixed, Reopen")}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-slate-700 leading-relaxed">
                {t(
                  "citizen.tracking.feedback_pending_hint",
                  "Feedback rating and reopen appeal activate once the ward officer marks this grievance resolved."
                )}
              </p>
            )}
          </section>
        </div>

        {/* Conditional Official Case Log & Inquiries (visible whenever department communications exist) */}
        {complaint.messages && complaint.messages.length > 0 && (
          <section className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <h3 className="font-display font-bold text-sm text-landing-navy">
                  {t("citizen.tracking.messages_title", "Official Case Log & Inquiries")}
                </h3>
              </div>
              <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-md text-[10px] font-mono font-bold uppercase tracking-wide">
                MCC Audit Trail
              </span>
            </div>

            <CitizenMessageThread messages={complaint.messages} />
          </section>
        )}
      </div>

      {/* Modals */}
      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        trackingId={trackingId}
        onFeedbackSubmitted={handleFeedbackSubmitted}
      />

      <ReopenModal
        isOpen={reopenOpen}
        onClose={() => setReopenOpen(false)}
        trackingId={trackingId}
        onReopenSubmitted={handleReopenSubmitted}
      />
    </div>
  );
}
