import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  MapPin,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  User,
  Languages,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building2,
  Copy,
  Check,
  Calendar,
  Wrench,
  Image as ImageIcon,
  Maximize2,
  MessageSquare,
  BarChart3,
  Construction,
  Trash2,
  ChevronRight,
  ThumbsUp,
  Camera,
} from "lucide-react";
import { officerApi } from "../../../api/officerApi";
import { AiTriageFeedbackBox } from "../components/AiTriageFeedbackBox";
import { EvidenceIntegrityPanel } from "../components/EvidenceIntegrityPanel";
import { PriorityScoreCard } from "../../../components/priority/PriorityScoreCard";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Spinner } from "../../../components/ui/Spinner";
import { OfficerStatusModal } from "../components/OfficerStatusModal";
import { OfficerMessageThread } from "../components/OfficerMessageThread";
import MapView from "../../../components/maps/MapView";
import { buildOsmUrl, extractLatLng } from "../../../components/maps/geoUtils";
import { useToast } from "../../../components/ui/Toast";
import { formatIstDateTime } from "../../../utils/dateTime";

const AUDIT_MILESTONES = [
  { key: "submitted", label: "Submitted", fallbackDesc: "Complaint filed by citizen" },
  { key: "under_review", label: "Under Review", fallbackDesc: "Verification by field team" },
  { key: "in_progress", label: "In Progress", fallbackDesc: "Task assigned to contractor" },
  { key: "resolved", label: "Resolved", fallbackDesc: "Issue fixed and closed" },
];

const HERO_STATUS_STYLE = {
  submitted: "bg-sky-100/95 text-sky-900 border-sky-200",
  under_review: "bg-purple-100/95 text-purple-900 border-purple-200",
  in_progress: "bg-amber-100/95 text-amber-900 border-amber-200",
  resolved: "bg-emerald-100/95 text-emerald-900 border-emerald-200",
  reopened: "bg-orange-100/95 text-orange-900 border-orange-200",
  closed: "bg-slate-100/95 text-slate-800 border-slate-200",
  rejected: "bg-rose-100/95 text-rose-900 border-rose-200",
};

const CHECK_LABELS = {
  capture_origin: "Capture Origin",
  ai_markers: "AI Markers",
  editing_markers: "Editing Markers",
  exif_consistency: "EXIF Consistency",
  timestamp_freshness: "Timestamp Freshness",
  location_match: "Location Match",
  c2pa_manifest: "C2PA Manifest",
  makernote_present: "MakerNote Present",
  exif_metadata_present: "EXIF Metadata",
  timestamp_recent: "Timestamp Recent",
  gps_matches_pin: "GPS Matches Pin",
  browser_matches_pin: "Browser Matches Pin",
  inside_service_area: "Inside Mysuru",
  no_editing_software: "No Editing Software",
  not_near_duplicate: "Not Near Duplicate",
};

const LANGUAGE_LABELS = {
  en: "EN (English)",
  kn: "KN (ಕನ್ನಡ)",
};

export function OfficerComplaintDetailPage() {
  const { trackingId } = useParams();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [evidenceImgLoading, setEvidenceImgLoading] = useState(true);
  const [evidenceImgError, setEvidenceImgError] = useState(false);
  const [evidenceImgRetry, setEvidenceImgRetry] = useState(0);
  const [afterImgError, setAfterImgError] = useState(false);
  const [afterUploading, setAfterUploading] = useState(false);
  const [afterUploadError, setAfterUploadError] = useState(null);

  // 1. Fetch Complaint Detail
  const {
    data: complaint,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["officerComplaintDetail", trackingId],
    queryFn: () => officerApi.getComplaintDetail(trackingId),
    staleTime: 5000,
  });

  // 2. Status Update Mutation
  const statusMutation = useMutation({
    mutationFn: (payload) =>
      officerApi.updateComplaintStatus(payload.tracking_id, {
        from_status: payload.from_status,
        to_status: payload.to_status,
        note: payload.note,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["officerComplaintDetail", trackingId], updated);
      queryClient.invalidateQueries({ queryKey: ["officerComplaints"] });
      toast.success(t("officer.toast.status_updated", "Status updated successfully"));
    },
    onError: (err) => {
      const msg = err?.response?.data?.error?.message || err.message || "Status update failed";
      toast.error(msg);
    },
  });

  // 3. Message Post Mutation
  const messageMutation = useMutation({
    mutationFn: (text) => officerApi.sendOfficerMessage(trackingId, text),
    onSuccess: (newMsg) => {
      queryClient.setQueryData(["officerComplaintDetail", trackingId], (old) => {
        if (!old) return old;
        return {
          ...old,
          messages: [...(old.messages || []), newMsg],
        };
      });
      toast.success(t("officer.toast.message_sent", "Message sent to citizen"));
    },
    onError: (err) => {
      const msg = err?.response?.data?.error?.message || err.message || "Failed to send message";
      toast.error(msg);
    },
  });

  // 4. After-Photo Upload Helper
  const handleUploadAfterPhoto = async (tId, file) => {
    const res = await officerApi.uploadAfterPhoto(tId, file);
    setAfterImgError(false);
    queryClient.invalidateQueries({ queryKey: ["officerComplaintDetail", trackingId] });
    return res;
  };

  const handleDirectAfterPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAfterUploadError(null);
    setAfterUploading(true);
    try {
      await handleUploadAfterPhoto(complaint.tracking_id, file);
      toast.success(
        t("officer.detail.after_photo_uploaded_ok", "Resolution proof photo uploaded.")
      );
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        t("officer.detail.after_photo_upload_err", "Failed to upload resolution proof photo.");
      setAfterUploadError(msg);
      toast.error(msg);
    } finally {
      setAfterUploading(false);
      e.target.value = "";
    }
  };

  const handleCopyId = () => {
    if (!navigator.clipboard || !complaint?.tracking_id) return;
    navigator.clipboard.writeText(complaint.tracking_id).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)] py-20 px-4">
        <div className="max-w-md mx-auto glass-panel p-12 rounded-3xl border border-white/95 text-center shadow-xs">
          <Spinner size="lg" className="mx-auto mb-3 text-blue-600" />
          <p className="text-sm text-slate-600">
            {t("common.loading", "Loading grievance details...")}
          </p>
        </div>
      </div>
    );
  }

  if (isError || !complaint) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)] py-16 px-4">
        <div className="max-w-xl mx-auto glass-panel bg-rose-50/85 border border-rose-200 p-8 rounded-3xl text-center text-rose-800 shadow-sm">
          <h2 className="font-display text-lg font-bold mb-2">
            {t("officer.detail.not_found_title", "Grievance Not Found")}
          </h2>
          <p className="text-xs text-rose-600 mb-6">
            {error?.response?.data?.error?.message ||
              t(
                "officer.detail.not_found_desc",
                "This grievance does not exist or does not belong to your department division."
              )}
          </p>
          <Link to="/officer/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              {t("officer.detail.back_to_dashboard", "Back to Queue")}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const coordinates = complaint.location?.coordinates || [0, 0];
  const pinCoords = extractLatLng(complaint.location);
  const osmUrl = pinCoords ? buildOsmUrl(pinCoords.lat, pinCoords.lng) : "#";
  const evidence = complaint.evidence;
  const isGarbage = complaint.category === "garbage";
  const CategoryGlyph = isGarbage ? Trash2 : Construction;
  const langCode = (complaint.citizen?.language || "en").toLowerCase();
  const langDisplay = LANGUAGE_LABELS[langCode] || langCode.toUpperCase();
  const heroStatusClass = HERO_STATUS_STYLE[complaint.status] || HERO_STATUS_STYLE.submitted;

  // Map status history entries by target status for the horizontal milestone strip
  const historyByStatus = {};
  for (const entry of complaint.status_history || []) {
    const k = entry.to || entry.status;
    if (k) historyByStatus[k] = entry;
  }
  const extraHistory = (complaint.status_history || []).filter(
    (entry) => !["submitted", "under_review", "in_progress", "resolved"].includes(entry.to)
  );
  const stageOrder = ["submitted", "under_review", "in_progress", "resolved"];
  const activeRank = stageOrder.indexOf(complaint.status);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_48%,#EDF7F1_100%)]">
      {/* Subtle Ambient Frosted Background Glows */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-44 -right-24 w-96 h-96 rounded-full bg-emerald-200/30 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-10 left-1/3 w-80 h-80 rounded-full bg-blue-100/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
        {/* Top Navigation Breadcrumb & Division Pill */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Link
              to="/officer/dashboard"
              className="inline-flex items-center gap-1.5 text-landing-navy hover:text-blue-700 font-display font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t("officer.detail.back_to_queue", "Back to Department Queue")}</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="font-display font-semibold text-landing-navy">
              {t("citizen.tracking.page_breadcrumb", "Grievance Details")}
            </span>
          </nav>

          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/90 text-[11px] font-mono font-bold text-landing-navy shadow-2xs uppercase">
            <Building2 className="w-3.5 h-3.5 text-blue-700" />
            <span>{complaint.department_code || "MCC"} DIVISION</span>
          </span>
        </div>

        {/* Hero Officer Decision Banner */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] p-5 sm:p-6 shadow-[0_20px_48px_rgba(11,43,102,0.22)] border border-white/20">
          <div
            className="pointer-events-none absolute -bottom-14 -left-10 w-60 h-32 rounded-full bg-emerald-400/25 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-12 -right-8 w-64 h-32 rounded-full bg-emerald-400/20 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            {/* Left Icon, Title, Docket ID & Timestamp */}
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/25 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shrink-0 shadow-inner">
                <CategoryGlyph className="w-8 h-8" />
              </div>

              <div className="space-y-1 min-w-0">
                <h1 className="font-display text-2xl sm:text-[28px] font-bold text-white capitalize leading-tight">
                  {t(`categories.${complaint.category}`, complaint.category)}
                </h1>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-blue-100/95 font-mono">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Grievance ID:</span>
                    <strong className="font-bold text-white">{complaint.tracking_id}</strong>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      title="Copy Tracking ID"
                      className="p-0.5 rounded hover:bg-white/15 text-blue-100 hover:text-white transition-colors"
                    >
                      {copiedId ? (
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </span>
                  {complaint.master_complaint_id && (
                    <Link
                      to="/admin/clusters"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-mono transition-colors"
                      title="View clustered master civic issue"
                    >
                      <span>Master: {complaint.master_complaint_id}</span>
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-100/90 pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-200" />
                    <span>
                      {t("officer.detail.lodged_on", "Lodged on {{date}}", {
                        date: formatIstDateTime(complaint.created_at),
                      })}
                    </span>
                  </span>

                  {Boolean(complaint.upvotes && complaint.upvotes > 0) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-white font-semibold text-[11px]">
                      <ThumbsUp className="w-3 h-3" />
                      {complaint.upvotes} {complaint.upvotes === 1 ? "upvote" : "upvotes"}
                    </span>
                  )}

                  {complaint.possible_duplicate_of && (
                    <span
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100/95 text-amber-900 font-semibold text-[11px]"
                      title="Citizen indicated this might be duplicate of earlier complaint"
                    >
                      Possible duplicate of {complaint.possible_duplicate_of}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Status, Severity & Update Button */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-display font-bold capitalize shadow-xs ${heroStatusClass}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t(`status.${complaint.status}`, complaint.status)}</span>
              </span>

              {complaint.severity && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-display font-bold capitalize shadow-xs ${
                    complaint.severity === "high"
                      ? "bg-rose-100/95 text-rose-900 border-rose-200"
                      : complaint.severity === "medium"
                      ? "bg-amber-100/95 text-amber-900 border-amber-200"
                      : complaint.severity === "low"
                      ? "bg-emerald-100/95 text-emerald-900 border-emerald-200"
                      : "bg-slate-100/95 text-slate-700 border-slate-200"
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>
                    Severity:{" "}
                    {complaint.severity === "pending"
                      ? t("officer.severity.pending", "Pending")
                      : t(`officer.severity.${complaint.severity}`, complaint.severity)}
                  </span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsStatusModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/40 font-display text-xs sm:text-sm font-bold shadow-md transition-all"
              >
                <Wrench className="w-4 h-4" />
                <span>{t("officer.detail.update_status_btn", "Update Status / Resolve")}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Category Mismatch Warning Banner */}
        {complaint.category_mismatch && (
          <div className="glass-panel bg-amber-50/90 border border-amber-300/90 p-4 rounded-2xl shadow-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-display text-sm font-bold text-amber-950">
                {t("officer.detail.mismatch_title", "Category Mismatch Warning")}
              </h4>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                {t(
                  "officer.detail.mismatch_desc",
                  "Reported by citizen as {{claimed}}, but AI vision detected {{detected}} ({{conf}}% confidence). Please check the photo carefully before field dispatch.",
                  {
                    claimed: complaint.category,
                    detected: complaint.ai?.category || "other",
                    conf: Math.round((complaint.ai?.category_confidence || 0) * 100),
                  }
                )}
              </p>
            </div>
          </div>
        )}

        {/* ROW 1: Primary Case Context (Location/Map + Photo Evidence, balanced 7/5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* LEFT (7 cols): Citizen Info + Location, Map & Description */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Citizen Context (Strict Minimal Exposure) */}
            <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <h2 className="font-display text-base font-bold text-landing-navy">
                  {t("officer.detail.citizen_title", "Citizen Information")}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center gap-3 bg-white/75 border border-slate-200/75 rounded-2xl px-4 py-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 font-medium">
                      {t("officer.detail.citizen_name", "Display Name")}
                    </div>
                    <div className="font-display font-bold text-sm text-landing-navy truncate">
                      {complaint.citizen?.name || "Citizen"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-white/75 border border-slate-200/75 rounded-2xl px-4 py-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Languages className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 font-medium">
                      {t("officer.detail.preferred_lang", "Preferred Language")}
                    </div>
                    <div className="font-display font-bold text-sm text-landing-navy">
                      {langDisplay}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Grievance Location & Description */}
            <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-3.5 flex-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <h2 className="font-display text-base font-bold text-landing-navy">
                  {t("officer.detail.location_title", "Grievance Location & Description")}
                </h2>
              </div>

              <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-landing-navy truncate">
                      {complaint.locality || "Mysuru"}
                      {complaint.pincode ? ` (${complaint.pincode})` : ""}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      GPS: {coordinates[1].toFixed(5)}, {coordinates[0].toFixed(5)}
                    </div>
                  </div>
                </div>

                <a
                  href={osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-display font-semibold text-landing-navy shadow-2xs shrink-0 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>{t("officer.detail.open_maps", "View on OpenStreetMap")}</span>
                </a>
              </div>

              {pinCoords && (
                <div className="rounded-2xl overflow-hidden border border-slate-200/90 shadow-2xs">
                  <MapView
                    lat={pinCoords.lat}
                    lng={pinCoords.lng}
                    height={240}
                    showExternalLink={false}
                  />
                </div>
              )}

              {complaint.description && (
                <div className="bg-white/80 border border-slate-200/80 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs font-bold text-landing-navy mb-0.5">
                      {t("officer.detail.description", "Citizen Description")}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {complaint.description}
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT (5 cols): Submitted Photo Evidence + Resolution Proof Photo */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Submitted Photo Evidence */}
            <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-3.5 flex-1 flex flex-col">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <h2 className="font-display text-base font-bold text-landing-navy">
                  {t("officer.detail.evidence_photo", "Submitted Photo Evidence")}
                </h2>
              </div>

              {evidence?.public_url && !evidenceImgError ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200/90 bg-white/80 flex-1 flex flex-col">
                  <div className="relative w-full min-h-[250px] flex-1 bg-slate-100">
                    {evidenceImgLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-100 animate-pulse text-xs text-slate-500">
                        {t("common.loading", "Loading...")}
                      </div>
                    )}
                    <img
                      key={evidenceImgRetry}
                      src={evidence.public_url}
                      alt="Citizen Evidence"
                      onLoad={() => setEvidenceImgLoading(false)}
                      onError={() => {
                        setEvidenceImgLoading(false);
                        setEvidenceImgError(true);
                      }}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                      onClick={() => window.open(evidence.public_url, "_blank")}
                    />
                    <button
                      type="button"
                      onClick={() => window.open(evidence.public_url, "_blank")}
                      title="Open full-resolution image"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-slate-900/70 backdrop-blur-sm text-white flex items-center justify-center border border-white/20 hover:bg-slate-900/90 transition-colors"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="px-3 py-2 bg-slate-50/90 border-t border-slate-200/70 text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t("officer.detail.click_to_zoom", "Click photo to open full-resolution")}</span>
                  </div>
                </div>
              ) : evidence?.public_url && evidenceImgError ? (
                <div className="p-8 text-center text-xs text-slate-600 bg-white/80 border border-rose-200 rounded-2xl space-y-2.5 flex-1 flex flex-col items-center justify-center">
                  <p>{t("officer.detail.photo_load_failed", "Failed to load evidence photo.")}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEvidenceImgError(false);
                      setEvidenceImgLoading(true);
                      setEvidenceImgRetry((c) => c + 1);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700"
                  >
                    {t("common.retry", "Try Again")}
                  </button>
                </div>
              ) : (
                <div className="p-10 text-center text-xs text-slate-500 bg-white/70 border border-dashed border-slate-200 rounded-2xl flex-1 flex items-center justify-center">
                  {t("officer.detail.no_photo", "No public preview available")}
                </div>
              )}
            </section>

            {/* Resolution Proof Photo (Upload / Preview) */}
            <section className="glass-panel bg-emerald-50/60 p-5 rounded-3xl border border-emerald-200/90 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-950 font-display font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t("officer.detail.after_photo_title", "Resolution Proof Photo")}</span>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-display font-semibold cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {afterUploading
                      ? t("common.loading", "Uploading...")
                      : complaint.after_photo_url
                      ? t("officer.detail.after_photo_replace_btn", "Replace Photo")
                      : t("officer.detail.after_photo_upload_btn", "Upload Resolved Photo")}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={afterUploading}
                    onChange={handleDirectAfterPhotoChange}
                    className="sr-only"
                    aria-label={t("officer.detail.after_photo_upload_btn", "Upload Resolved Photo")}
                  />
                </label>
              </div>

              {afterUploadError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {afterUploadError}
                </p>
              )}

              {complaint.after_photo_url && !afterImgError ? (
                <div className="relative rounded-2xl overflow-hidden border border-emerald-300 bg-white">
                  <img
                    src={complaint.after_photo_url}
                    alt="After Resolution Proof"
                    onError={() => setAfterImgError(true)}
                    className="w-full h-44 object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                    onClick={() => window.open(complaint.after_photo_url, "_blank")}
                  />
                </div>
              ) : (
                <p className="text-xs text-emerald-900/80">
                  {t(
                    "officer.detail.after_photo_empty",
                    "No resolution proof photo uploaded yet. Upload a post-repair photo before or when marking resolved."
                  )}
                </p>
              )}
            </section>
          </div>
        </div>

        {/* ROW 2: Balanced AI & Verification Intelligence Grid (6 / 6 split — eliminates blank column!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT (6 cols): AI Vision Triage + Evidence Integrity */}
          <div className="lg:col-span-6 space-y-5">
            {/* AI Vision Triage Card */}
            <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h2 className="font-display text-base font-bold text-landing-navy">
                    {t("officer.detail.ai_title", "AI Vision Triage")}
                  </h2>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-display font-bold px-2.5 py-1 rounded-full border capitalize ${
                    complaint.ai?.status === "completed"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : complaint.ai?.status === "failed"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {complaint.ai?.status === "completed" && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  )}
                  <span>{complaint.ai?.status || "Pending"}</span>
                </span>
              </div>

              {complaint.ai?.status === "completed" ? (
                <AiTriageFeedbackBox
                  trackingId={complaint.tracking_id}
                  ai={complaint.ai}
                  initialFeedback={complaint.ai_feedback}
                  CategoryIcon={CategoryGlyph}
                  onFeedbackSaved={(saved) => {
                    queryClient.setQueryData(["officerComplaintDetail", trackingId], (prev) =>
                      prev ? { ...prev, ai_feedback: saved } : prev
                    );
                    queryClient.invalidateQueries({ queryKey: ["officerComplaintDetail", trackingId] });
                  }}
                />
              ) : (
                <div className="text-xs text-slate-600 p-4 bg-white/70 border border-slate-200/75 rounded-2xl text-center space-y-1">
                  <div className="font-semibold text-slate-700">
                    {t("officer.detail.ai_not_available", "AI analysis not available")}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {complaint.ai?.error
                      ? complaint.ai.error
                      : t(
                          "officer.detail.ai_not_available_desc",
                          "Automated triage is disabled or has not completed for this complaint."
                        )}
                  </div>
                </div>
              )}
            </section>

            {/* Evidence Integrity Breakdown */}
            <section className="glass-panel p-5 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h2 className="font-display text-base font-bold text-landing-navy">
                    {t("officer.detail.trust_card", "Evidence Integrity")}
                  </h2>
                </div>

                <Badge variant={evidence?.trust_band || "medium"} size="md">
                  {evidence?.trust_band === "high" ? (
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 mr-1" />
                  )}
                  {t(
                    `officer.trust.${evidence?.trust_band || "medium"}`,
                    evidence?.trust_band || "Medium"
                  )}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                {/* Score Card */}
                <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display text-xl font-black text-landing-navy leading-tight">
                      {evidence?.trust_score !== null && evidence?.trust_score !== undefined
                        ? `${evidence.trust_score}/100`
                        : "N/A"}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {t("officer.detail.composite_score", "Evidence Trust Score")}
                    </div>
                  </div>
                </div>

                {/* Pipeline Verifications Summary */}
                <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 flex flex-col justify-center">
                  <div className="text-[11px] font-bold text-slate-700 mb-1.5">
                    {t("officer.detail.pipeline_checks", "Pipeline Verifications:")}
                  </div>
                  {evidence?.checks && Object.keys(evidence.checks).length > 0 ? (
                    <div className="space-y-1">
                      {Object.entries(evidence.checks).map(([check, statusVal]) => {
                        const normalized =
                          statusVal === true
                            ? "pass"
                            : statusVal === false
                            ? "flag"
                            : String(statusVal || "info").toLowerCase();
                        const badgeClass =
                          normalized === "pass"
                            ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                            : normalized === "fail"
                            ? "text-rose-700 bg-rose-50 border-rose-200"
                            : normalized === "flag"
                            ? "text-amber-700 bg-amber-50 border-amber-200"
                            : "text-slate-600 bg-slate-100 border-slate-200";
                        return (
                          <div
                            key={check}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-slate-600 truncate">
                              {CHECK_LABELS[check] || check.replace(/_/g, " ")}
                            </span>
                            <span
                              className={`font-bold text-[10px] border px-1.5 py-0.5 rounded shrink-0 uppercase ${badgeClass}`}
                            >
                              {normalized}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">
                      {t(
                        "officer.detail.checks_unavailable",
                        "Verification checks unavailable for legacy record"
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Provenance Details (Capture Path, Device, Time, Pin Distance) */}
              {evidence && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 bg-white/70 rounded-2xl border border-slate-200/80 text-[11px]">
                  <div>
                    <span className="text-slate-500 block font-medium">
                      {t("officer.detail.capture_path", "Capture Path")}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {evidence.policy?.capture_path === "live_session"
                        ? t("officer.detail.capture_path_live", "Verified Live Session")
                        : evidence.policy?.capture_path === "camera_original"
                        ? t("officer.detail.capture_path_camera", "Original Camera EXIF")
                        : evidence.capture_method || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block font-medium">
                      {t("officer.detail.device_info", "Camera Device")}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {evidence.exif?.make || evidence.exif?.model
                        ? [evidence.exif?.make, evidence.exif?.model].filter(Boolean).join(" ")
                        : evidence.policy?.capture_path === "live_session"
                        ? t("officer.detail.device_web_camera", "Browser live camera")
                        : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block font-medium">
                      {t("officer.detail.captured_time", "Captured / Received (IST)")}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {evidence.exif?.captured_at
                        ? `${formatIstDateTime(evidence.exif.captured_at)} (${evidence.exif.offset_source === "offset_tag" ? "EXIF TZ" : "IST"})`
                        : evidence.received_at
                        ? formatIstDateTime(evidence.received_at)
                        : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block font-medium">
                      {t("officer.detail.pin_distance", "Distance from Pin")}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {evidence.gps_distance_m != null
                        ? `${evidence.gps_distance_m >= 1000 ? `${(evidence.gps_distance_m / 1000).toFixed(2)} km` : `${Math.round(evidence.gps_distance_m)} m`} (EXIF GPS)`
                        : evidence.browser_distance_m != null
                        ? `${evidence.browser_distance_m >= 1000 ? `${(evidence.browser_distance_m / 1000).toFixed(2)} km` : `${Math.round(evidence.browser_distance_m)} m`} (Browser GPS)`
                        : "N/A"}
                    </span>
                  </div>
                </div>
              )}

              {evidence?.breakdown && Object.keys(evidence.breakdown).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {Object.entries(evidence.breakdown).map(([k, pts]) => (
                    <span
                      key={k}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        pts >= 0
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {k}: {pts > 0 ? `+${pts}` : pts}
                    </span>
                  ))}
                </div>
              )}

              {evidence?.flags && evidence.flags.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] font-bold text-rose-700 mb-1">
                    {t("officer.detail.active_flags", "Active Flags:")}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {evidence.flags.map((flag) => (
                      <Badge key={flag} variant="rejected" size="sm">
                        {flag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <EvidenceIntegrityPanel
                trackingId={complaint.tracking_id}
                initialReport={evidence?.integrity_report}
                initialReview={evidence?.manual_review}
              />
            </section>
          </div>

          {/* RIGHT (6 cols): AI Priority Score, 6-Factor Breakdown, OSM Sensitive Locations & Override */}
          <div className="lg:col-span-6">
            <PriorityScoreCard trackingId={complaint.tracking_id} />
          </div>
        </div>

        {/* ROW 3: Full-Width Official Citizen Communication */}
        <OfficerMessageThread
          messages={complaint.messages}
          onSendMessage={(txt) => messageMutation.mutateAsync(txt)}
          isSending={messageMutation.isPending}
        />

        {/* Full-Width Bottom Official Audit & Status History Horizontal Stepper */}
        <section className="glass-panel p-5 sm:p-6 rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="font-display text-base font-bold text-landing-navy">
              {t("officer.detail.history_title", "Official Audit & Status History")}
            </h2>
          </div>

          <div className="relative">
            {/* Horizontal connecting line behind milestone dots on desktop */}
            <div
              className="hidden sm:block absolute top-2.5 left-6 right-6 h-0.5 bg-slate-200/90 z-0"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
              {AUDIT_MILESTONES.map((milestone, idx) => {
                const entry = historyByStatus[milestone.key];
                const reached =
                  Boolean(entry) ||
                  complaint.status === "closed" ||
                  (activeRank >= 0 && idx <= activeRank);
                const isActive = complaint.status === milestone.key;

                return (
                  <div key={milestone.key} className="flex flex-col gap-2.5">
                    {/* Top Node Circle */}
                    <div className="hidden sm:flex items-center pl-4">
                      {reached ? (
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center ring-4 ring-white shadow-2xs">
                          <Check className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-white border-2 border-slate-300 ring-4 ring-white" />
                      )}
                    </div>

                    {/* Stage Box */}
                    <div
                      className={`rounded-2xl p-3.5 border flex-1 flex flex-col justify-between transition-all ${
                        isActive || reached
                          ? "bg-emerald-50/75 border-emerald-200/90 shadow-2xs"
                          : "bg-white/70 border-slate-200/80"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {reached ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-display text-xs sm:text-sm font-bold text-landing-navy capitalize">
                            {t(`status.${milestone.key}`, milestone.label)}
                          </div>

                          {entry ? (
                            <>
                              <div className="text-[11px] text-slate-600 break-words">
                                {t("officer.history.by", "By:")} {entry.by} ({entry.role})
                              </div>
                              {entry.note && (
                                <p className="text-[11px] text-slate-700 bg-white/80 px-2 py-1 rounded-lg border border-emerald-200/60 mt-1">
                                  {entry.note}
                                </p>
                              )}
                              <div className="text-[10px] font-mono text-slate-500 pt-0.5">
                                {formatIstDateTime(entry.at)}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-[11px] text-slate-500">
                                {milestone.fallbackDesc}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">—</div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Extra Transition Events (Reopened, Rejected, Closed, Forwarded) */}
          {extraHistory.length > 0 && (
            <div className="pt-3 border-t border-slate-200/70 grid grid-cols-1 md:grid-cols-2 gap-3">
              {extraHistory.map((entry, idx) => (
                <div
                  key={idx}
                  className="bg-white/80 border border-slate-200/80 rounded-2xl p-3 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-display font-bold text-landing-navy capitalize">
                      {t(`status.${entry.to}`, entry.to)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t("officer.history.by", "By:")} {entry.by} ({entry.role})
                    </div>
                    {entry.note && (
                      <p className="text-[11px] text-slate-700 mt-1">{entry.note}</p>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {formatIstDateTime(entry.at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Status Transition Action Modal */}
        <OfficerStatusModal
          isOpen={isStatusModalOpen}
          onClose={() => setIsStatusModalOpen(false)}
          complaint={complaint}
          onUpdateStatus={(payload) => statusMutation.mutateAsync(payload)}
          onUploadAfterPhoto={handleUploadAfterPhoto}
          isLoading={statusMutation.isPending}
        />
      </div>
    </div>
  );
}
