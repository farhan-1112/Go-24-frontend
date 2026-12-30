import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  CheckCircle2,
  Check,
  Copy,
  AlertCircle,
  Send,
  ThumbsUp,
  MapPin,
  AlertTriangle,
  Wrench,
  ShieldCheck,
  Camera,
  ClipboardCheck,
  Crosshair,
  FileText,
  Image as ImageIcon,
  Layers,
  Info,
  Lightbulb,
  Maximize2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { CategoryPicker } from "../components/CategoryPicker";
import { LocationPicker } from "../../../components/maps/LocationPicker";
import MapView from "../../../components/maps/MapView";
import { isInsideMysuruBoundary } from "../../../components/maps/geoUtils";
import { PhotoCapture } from "../components/PhotoCapture";
import { citizenApi } from "../api/citizenApi";

export function NewComplaintPage() {
  const { t } = useTranslation();

  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [reportingMode, setReportingMode] = useState("manual"); // "manual" | "ai"
  const [idempotencyKey, setIdempotencyKey] = useState("");

  // AI pre-analysis state
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiAnalyzeError, setAiAnalyzeError] = useState(null);

  // Form fields
  const [category, setCategory] = useState("");
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [locality, setLocality] = useState("");
  const [pincode, setPincode] = useState("");
  const [browserLocation, setBrowserLocation] = useState(null);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [captureMethod, setCaptureMethod] = useState("web_camera");
  const [captureSessionId, setCaptureSessionId] = useState(null);
  const [captureSessionError, setCaptureSessionError] = useState(null);

  const [description, setDescription] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitErrorCode, setSubmitErrorCode] = useState(null);
  const [createdComplaint, setCreatedComplaint] = useState(null);
  const [copied, setCopied] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  // Duplicate detection & upvote state
  const [checkingNearby, setCheckingNearby] = useState(false);
  const [nearbyDuplicates, setNearbyDuplicates] = useState([]);
  const [showDuplicatePrompt, setShowDuplicatePrompt] = useState(false);
  const [possibleDuplicateOf, setPossibleDuplicateOf] = useState(null);
  const [upvoting, setUpvoting] = useState(false);
  const [upvotedSuccess, setUpvotedSuccess] = useState(false);
  const [upvoteError, setUpvoteError] = useState(null);

  // Initialize UUIDv4 idempotency key on mount
  useEffect(() => {
    if (window.crypto && window.crypto.randomUUID) {
      setIdempotencyKey(window.crypto.randomUUID());
    } else {
      setIdempotencyKey(`idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
    }
  }, []);

  useEffect(() => {
    if (!photoModalOpen) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") setPhotoModalOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [photoModalOpen]);

  useEffect(() => {
    if (currentStep !== 3 || lat == null || lng == null || captureSessionId) return;
    let active = true;
    setCaptureSessionError(null);
    citizenApi
      .createCaptureSession(lat, lng)
      .then((res) => {
        if (active && res?.session_id) {
          setCaptureSessionId(res.session_id);
        }
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          t(
            "citizen.new.session_error",
            "Could not initialize verified camera session. Please retry or check your network."
          );
        setCaptureSessionError(msg);
      });
    return () => {
      active = false;
    };
  }, [currentStep, lat, lng, captureSessionId, t]);

  const handleLocationChange = ({ lat: nextLat, lng: nextLng, locality, pincode }) => {
    setLat((prevLat) => {
      if (prevLat !== nextLat) setCaptureSessionId(null);
      return nextLat;
    });
    setLng((prevLng) => {
      if (prevLng !== nextLng) setCaptureSessionId(null);
      return nextLng;
    });
    setLocality(locality);
    setPincode(pincode);
  };

  const handlePhotoChange = ({ file, previewUrl, captureMethod }) => {
    setPhotoFile(file);
    setPhotoPreview(previewUrl);
    setCaptureMethod(captureMethod);
  };

  const handlePhotoClear = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setAiAnalysis(null);
    setAiAnalyzeError(null);
  };

  const runAiPreAnalysis = async (file) => {
    if (!file) return;
    setAiAnalyzing(true);
    setAiAnalyzeError(null);
    try {
      const res = await citizenApi.analyzeComplaintPhoto(file);
      setAiAnalysis(res);
      if (res?.suggested_form_category === "pothole" || res?.suggested_form_category === "garbage") {
        setCategory(res.suggested_form_category);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        t("citizen.new.ai_skipped_note", "AI pre-analysis is currently unavailable. Please select the category manually below.");
      setAiAnalyzeError(msg);
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleAiPhotoChange = ({ file, previewUrl, captureMethod: nextCaptureMethod }) => {
    handlePhotoChange({ file, previewUrl, captureMethod: nextCaptureMethod });
    runAiPreAnalysis(file);
  };

  const aiBlockedNoIssue =
    aiAnalysis?.status === "completed" && aiAnalysis?.is_civic_issue === false;
  const canProceedStep1 = Boolean(category) && !aiBlockedNoIssue;
  const canProceedStep2 =
    lat != null &&
    lng != null &&
    isInsideMysuruBoundary(lat, lng) &&
    Boolean(locality.trim()) &&
    /^5700(0[1-9]|[12]\d|30)$/.test(pincode.trim());
  const canProceedStep3 = Boolean(photoFile);

  const handleProceedFromStep2 = async () => {
    if (!canProceedStep2) return;
    setCheckingNearby(true);
    setUpvoteError(null);
    try {
      const res = await citizenApi.getNearbyComplaints(lat, lng, category);
      if (res?.items && res.items.length > 0) {
        setNearbyDuplicates(res.items);
        setShowDuplicatePrompt(true);
        setCurrentStep(3);
      } else {
        setNearbyDuplicates([]);
        setShowDuplicatePrompt(false);
        setCurrentStep(3);
      }
    } catch (err) {
      console.warn("Nearby check error:", err);
      setCurrentStep(3);
    } finally {
      setCheckingNearby(false);
    }
  };

  const handleUpvoteDuplicate = async (opaqueId) => {
    setUpvoting(true);
    setUpvoteError(null);
    try {
      await citizenApi.upvoteComplaint(opaqueId);
      setUpvotedSuccess(true);
    } catch (err) {
      console.error("Upvote error:", err);
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to upvote complaint.";
      setUpvoteError(msg);
    } finally {
      setUpvoting(false);
    }
  };

  const handleDismissDuplicatePrompt = () => {
    if (nearbyDuplicates.length > 0) {
      setPossibleDuplicateOf(nearbyDuplicates[0].opaque_id);
    }
    setShowDuplicatePrompt(false);
    setCurrentStep(3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canProceedStep1 || !canProceedStep2 || !canProceedStep3 || aiBlockedNoIssue) return;

    setSubmitting(true);
    setSubmitError(null);
    setSubmitErrorCode(null);

    const formData = new FormData();
    formData.append("category", category);
    formData.append("photo", photoFile);
    formData.append("lat", String(lat));
    formData.append("lng", String(lng));
    formData.append("locality", locality.trim());
    formData.append("pincode", pincode.trim());
    if (description.trim()) {
      formData.append("description", description.trim());
    }
    formData.append("capture_method", captureMethod);
    if (captureSessionId) {
      formData.append("capture_session_id", captureSessionId);
    }
    if (possibleDuplicateOf) {
      formData.append("possible_duplicate_of", possibleDuplicateOf);
    }

    if (browserLocation) {
      if (browserLocation.browser_lat != null) {
        formData.append("browser_lat", String(browserLocation.browser_lat));
      }
      if (browserLocation.browser_lng != null) {
        formData.append("browser_lng", String(browserLocation.browser_lng));
      }
      if (browserLocation.browser_accuracy != null) {
        formData.append("browser_accuracy", String(browserLocation.browser_accuracy));
      }
    }

    try {
      const res = await citizenApi.createComplaint(formData, idempotencyKey);
      setCreatedComplaint(res);
    } catch (err) {
      console.error("Submission failed:", err);
      const errCode = err?.response?.data?.error?.code;
      const serverMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to lodge complaint. Please verify inputs.";
      const translated = errCode
        ? t(`errors.${errCode}`, { defaultValue: serverMsg })
        : serverMsg;
      setSubmitError(translated);
      setSubmitErrorCode(errCode || null);
      if (
        errCode === "CAPTURE_SESSION_EXPIRED" ||
        errCode === "CAPTURE_SESSION_USED" ||
        errCode === "INVALID_CAPTURE_SESSION"
      ) {
        setCaptureSessionId(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTrackingId = () => {
    if (createdComplaint?.tracking_id) {
      navigator.clipboard.writeText(createdComplaint.tracking_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleResetForm = () => {
    setCreatedComplaint(null);
    setCurrentStep(1);
    setCategory("");
    setLat(null);
    setLng(null);
    setLocality("");
    setPincode("");
    setPhotoFile(null);
    setPhotoPreview(null);
    setCaptureSessionId(null);
    setCaptureSessionError(null);
    setDescription("");
    setSubmitError(null);
    setSubmitErrorCode(null);
    if (window.crypto && window.crypto.randomUUID) {
      setIdempotencyKey(window.crypto.randomUUID());
    }
  };

  const selectedCategoryLabel =
    category === "pothole"
      ? t("citizen.categories.pothole_title", "Pothole / Road Damage")
      : category === "garbage"
      ? t("citizen.categories.garbage_title", "Garbage / Solid Waste")
      : "";

  const assignedDepartment =
    category === "pothole"
      ? {
          name: t("citizen.categories.pothole_dept", "Roads & Infrastructure"),
          code: "SEC-DIV-ROADS",
        }
      : category === "garbage"
      ? {
          name: t("citizen.categories.garbage_dept", "Sanitation & Solid Waste"),
          code: "SEC-DIV-SWM",
        }
      : {
          name: "Mysuru City Corporation Dispatch",
          code: "MCC-AUTO",
        };

  const wizardSteps = [
    {
      num: 1,
      title: t("citizen.new.step_category", "Category"),
      subtitle: t("citizen.new.step1_nav_desc", "Select grievance category"),
    },
    {
      num: 2,
      title: t("citizen.new.step_location", "Location"),
      subtitle: locality
        ? `${locality} (${pincode || "..."})`
        : t("citizen.new.step2_nav_desc", "Add issue location"),
    },
    {
      num: 3,
      title: t("citizen.new.step_photo", "Photo"),
      subtitle: photoFile
        ? photoFile.name
        : t("citizen.new.step3_nav_desc", "Upload evidence"),
    },
    {
      num: 4,
      title: t("citizen.new.step_review", "Review"),
      subtitle: t("citizen.new.step4_nav_desc", "Confirm & submit"),
    },
  ];

  // Upvote Success Screen
  if (upvotedSuccess) {
    return (
      <div className="relative min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_45%,#EDF7F1_100%)] py-12 px-4">
        <div className="max-w-xl mx-auto glass-panel rounded-3xl border border-white/95 shadow-[0_18px_46px_rgba(15,42,92,0.08)] p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto border border-sky-200">
            <ThumbsUp className="w-9 h-9" />
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-landing-navy">
              {t("citizen.form.upvote_success_title", "Support Added!")}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {t(
                "citizen.form.upvote_success_desc",
                "Your upvote was recorded on the existing complaint. You will help prioritize this issue for MCC officers."
              )}
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/citizen/dashboard">
              <Button className="w-full sm:w-auto px-6 bg-landing-green hover:bg-landing-green-hover text-white font-display">
                {t("citizen.tracking.back_dashboard", "Back to Grievances")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Final Confirmation Screen
  if (createdComplaint) {
    return (
      <div className="relative min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_45%,#EDF7F1_100%)] py-12 px-4">
        <div className="max-w-xl mx-auto glass-panel rounded-3xl border border-white/95 shadow-[0_18px_46px_rgba(15,42,92,0.08)] p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 text-landing-green rounded-2xl flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle className="w-9 h-9" />
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-landing-navy">
              {t("citizen.new.success_title", "Grievance Lodged Successfully!")}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t(
                "citizen.new.success_desc",
                "Your civic grievance has been routed to the relevant MCC department division for action."
              )}
            </p>
          </div>

          <div className="p-5 bg-white/90 border border-slate-200/80 rounded-2xl space-y-2 shadow-2xs">
            <span className="text-xs uppercase tracking-wider text-slate-500 font-display font-bold">
              {t("citizen.new.tracking_id_label", "Your Tracking ID")}
            </span>
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-xl sm:text-2xl font-bold text-landing-navy bg-slate-50 px-3.5 py-1.5 rounded-lg border border-slate-200 shadow-xs">
                {createdComplaint.tracking_id}
              </span>
              <button
                type="button"
                onClick={handleCopyTrackingId}
                className="p-2 text-slate-500 hover:text-landing-navy hover:bg-slate-100 rounded-lg border border-transparent hover:border-slate-200 transition-all"
                title="Copy Tracking ID"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
            {copied && (
              <span className="text-xs text-emerald-700 font-medium block">
                {t("citizen.new.copied", "Copied to clipboard!")}
              </span>
            )}
          </div>

          <div className="text-left text-xs text-slate-600 bg-sky-50/75 border border-sky-200/80 p-4 rounded-2xl space-y-1">
            <div className="font-display font-bold text-landing-navy">
              {t("citizen.new.sla_note_title", "Target Resolution Time: 24 Hours")}
            </div>
            <p>
              {t(
                "citizen.new.sla_note_desc",
                "You can track real-time progress, view officer updates, or communicate with the municipal officer from your dashboard."
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to={`/citizen/complaints/${createdComplaint.tracking_id}`}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 bg-landing-green hover:bg-landing-green-hover text-white font-display font-semibold rounded-xl text-sm transition-colors shadow-landing-btn"
            >
              {t("citizen.new.track_btn", "Track Grievance Now")}
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetForm}
              className="w-full sm:w-auto text-sm font-display"
            >
              {t("citizen.new.file_another_btn", "Lodge Another Report")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[linear-gradient(155deg,#EBF3FC_0%,#F6FAFE_48%,#EDF7F1_100%)] overflow-x-clip">
      {/* Ambient Frosted-Glass Depth Layer + Bottom Corner Organic Waves */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 w-[460px] h-[460px] rounded-full bg-sky-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-28 w-[420px] h-[420px] rounded-full bg-emerald-200/30 blur-3xl"
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        {/* 1. Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link
                to="/citizen/dashboard"
                className="inline-flex items-center text-xs font-display font-semibold text-slate-600 hover:text-landing-navy transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                {t("citizen.new.back_dashboard", "Back to Dashboard")}
              </Link>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-100/90 text-sky-700 border border-sky-200/80 font-display font-bold text-[11px] uppercase tracking-wider">
                {t("citizen.new.sakala_badge", "Sakala Integrated")}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/90 border border-sky-200/80 shadow-xs flex items-center justify-center text-sky-700 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-landing-navy tracking-tight">
                  {t("citizen.new.page_title", "File a Civic Complaint")}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  {t(
                    "citizen.new.page_subtitle",
                    "Report a municipal issue to Mysuru City Corporation. Your complaint will be routed to the concerned ward officer for resolution."
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 self-start md:self-auto shrink-0 whitespace-nowrap glass-panel bg-emerald-50/90 border border-emerald-200/90 px-3.5 py-2 rounded-full shadow-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] animate-pulse shrink-0" />
            <span className="font-display text-xs text-emerald-800 font-semibold">
              {t("citizen.new.gis_online", "MCC Central GIS: Online")}
            </span>
          </div>
        </div>

        {/* 2. Frosted Glass Horizontal 4-Step Stepper */}
        <div className="glass-panel rounded-2xl border border-white/95 px-4 sm:px-6 py-4 shadow-[0_12px_34px_rgba(15,42,92,0.06)]">
          <div className="grid grid-cols-2 lg:flex lg:items-center lg:justify-between gap-4 lg:gap-3">
            {wizardSteps.map((step, idx) => {
              const isCompleted = currentStep > step.num;
              const isActive = currentStep === step.num;
              const isLineGreen = currentStep > step.num;

              return (
                <React.Fragment key={step.num}>
                  <div className="flex items-center gap-3 min-w-0">
                    {isCompleted ? (
                      <div className="shrink-0 w-9 h-9 rounded-full bg-landing-green text-white flex items-center justify-center shadow-sm">
                        <Check className="w-4 h-4 stroke-[2.75]" />
                      </div>
                    ) : isActive ? (
                      <div className="shrink-0 w-9 h-9 rounded-full bg-landing-green text-white flex items-center justify-center font-display text-sm font-bold shadow-sm ring-4 ring-emerald-100">
                        {step.num}
                      </div>
                    ) : (
                      <div className="shrink-0 w-9 h-9 rounded-full bg-slate-200/85 text-slate-600 flex items-center justify-center font-display text-sm font-bold">
                        {step.num}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p
                        className={`font-display font-bold text-sm truncate ${
                          isActive || isCompleted ? "text-landing-navy" : "text-slate-500"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{step.subtitle}</p>
                    </div>
                  </div>

                  {idx < wizardSteps.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={`hidden lg:block h-0.5 flex-1 mx-2 rounded-full transition-colors ${
                        isLineGreen ? "bg-landing-green" : "bg-slate-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 3. Main Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Primary Glass Form Card (8 cols) */}
          <div className="lg:col-span-8 glass-panel rounded-3xl border border-white/95 shadow-[0_16px_44px_rgba(15,42,92,0.07)] overflow-hidden">
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              {/* STEP 1: Category Picker */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-landing-green shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-landing-navy">
                        {t("citizen.new.step1_title", "What type of issue are you reporting?")}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {t(
                          "citizen.new.step1_subtitle",
                          "Choose the category that best describes your grievance."
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Mode Toggle: Manual Complaint vs Complaint with AI */}
                  <div
                    role="group"
                    aria-label={t("citizen.new.reporting_mode_label", "Complaint reporting mode")}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setReportingMode("manual")}
                      className={`text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                        reportingMode === "manual"
                          ? "bg-emerald-50/90 border-landing-green ring-2 ring-emerald-200/70 shadow-2xs"
                          : "bg-white/75 border-slate-200/90 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          reportingMode === "manual"
                            ? "bg-landing-green text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-landing-navy">
                          {t("citizen.new.mode_manual", "Manual Complaint")}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {t("citizen.new.mode_manual_desc", "Choose category & location first")}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReportingMode("ai")}
                      className={`text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                        reportingMode === "ai"
                          ? "bg-sky-50/90 border-sky-600 ring-2 ring-sky-200/70 shadow-2xs"
                          : "bg-white/75 border-slate-200/90 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          reportingMode === "ai"
                            ? "bg-sky-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-landing-navy">
                          {t("citizen.new.mode_ai", "Complaint with AI")}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {t("citizen.new.mode_ai_desc", "Detect issue automatically from photo")}
                        </p>
                      </div>
                    </button>
                  </div>

                  {reportingMode === "ai" && (
                    <div className="rounded-2xl border border-sky-200/90 bg-sky-50/45 p-4 sm:p-5 space-y-4">
                      <PhotoCapture
                        file={photoFile}
                        previewUrl={photoPreview}
                        captureMethod={captureMethod}
                        onChange={handleAiPhotoChange}
                        onClear={handlePhotoClear}
                        onLocationCapture={setBrowserLocation}
                      />

                      {photoFile && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-600">
                            {aiAnalyzing
                              ? t("citizen.new.ai_analyzing", "Analyzing photo with Go-24 AI...")
                              : aiAnalysis?.model_version && aiAnalysis.model_version !== "disabled"
                              ? `${t("citizen.new.ai_result_title", "AI Vision Detection")} • ${aiAnalysis.model_version}`
                              : t("citizen.new.ai_result_title", "AI Vision Detection")}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={aiAnalyzing}
                            onClick={() => runAiPreAnalysis(photoFile)}
                            className="h-8 text-xs font-display rounded-lg bg-white"
                          >
                            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                            {t("citizen.new.ai_analyze_btn", "Analyze Photo with AI")}
                          </Button>
                        </div>
                      )}

                      {aiAnalyzeError && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                          {aiAnalyzeError}
                        </div>
                      )}

                      {aiAnalysis && aiAnalysis.status === "completed" && (
                        <div className="rounded-xl border border-sky-200 bg-white/95 p-4 space-y-3 shadow-2xs">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div>
                              <p className="text-slate-500 font-medium">
                                {t("citizen.new.ai_detected_issue", "Detected Issue")}
                              </p>
                              <p className="font-display font-bold text-landing-navy capitalize mt-0.5">
                                {aiAnalysis.fine_category === "no_road_defect"
                                  ? t("citizen.new.ai_no_issue", "No Issue Detected")
                                  : aiAnalysis.fine_category === "other_unsupported"
                                  ? t("citizen.new.ai_not_road", "No Road Issue (Unrelated)")
                                  : aiAnalysis.fine_category === "uncertain_image"
                                  ? t("citizen.new.ai_uncertain", "Uncertain")
                                  : (aiAnalysis.fine_category || aiAnalysis.category || "—").replace(/_/g, " ")}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500 font-medium">
                                {t("citizen.new.ai_confidence", "Confidence")}
                              </p>
                              <p className="font-mono font-bold text-sky-700 mt-0.5">
                                {Math.round((aiAnalysis.category_confidence || 0) * 100)}%
                              </p>
                              {aiAnalysis.defect_presence_confidence != null && (
                                <p className="text-[10px] text-slate-500">
                                  Presence: {Math.round(aiAnalysis.defect_presence_confidence * 100)}%
                                </p>
                              )}
                            </div>
                            <div>
                              <p className="text-slate-500 font-medium">
                                {t("citizen.new.ai_severity", "Estimated Severity")}
                              </p>
                              <p className="font-display font-bold text-landing-navy uppercase mt-0.5">
                                {aiAnalysis.severity === "pending"
                                  ? aiAnalysis.is_civic_issue === false
                                    ? "N/A"
                                    : "Uncertain"
                                  : aiAnalysis.severity || "pending"}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500 font-medium">
                                {t("citizen.new.ai_department", "Suggested Department")}
                              </p>
                              <p className="font-display font-bold text-emerald-700 mt-0.5">
                                {aiAnalysis.recommended_department || "—"}
                              </p>
                            </div>
                          </div>

                          {aiAnalysis.is_civic_issue === false ? (
                            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 space-y-2">
                              <div className="flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                  <p className="font-display font-bold text-rose-800">
                                    {t(
                                      "citizen.new.ai_no_issue_blocked_title",
                                      "No issue found — cannot proceed with this complaint"
                                    )}
                                  </p>
                                  <p className="text-rose-800/90">
                                    {t(
                                      "citizen.new.ai_no_issue_blocked_desc",
                                      "There is no road damage (pothole/crack) or garbage issue detected in this photo. Please upload a photo showing an actual issue, or proceed with some other complaint."
                                    )}
                                  </p>
                                  {aiAnalysis.relevance_reason && (
                                    <p className="text-[11px] text-rose-700 font-medium">
                                      {aiAnalysis.relevance_reason}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handlePhotoClear}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-800 font-semibold transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                {t("citizen.new.ai_retake_different", "Upload Different Photo")}
                              </button>
                            </div>
                          ) : (
                            <>
                              {(aiAnalysis.visual_quality?.is_blurry ||
                                aiAnalysis.visual_quality?.is_underexposed ||
                                aiAnalysis.visual_quality?.is_overexposed) && (
                                <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                  <span>
                                    {t(
                                      "citizen.new.ai_blur_warning",
                                      "This photo appears blurry or poorly lit; consider retaking for faster officer review."
                                    )}
                                  </span>
                                </div>
                              )}

                              <p className="text-xs text-slate-600 font-medium">
                                {t("citizen.new.ai_confirm_category", "Confirm or adjust the complaint category below:")}
                              </p>
                            </>
                          )}
                        </div>
                      )}

                      {aiAnalysis && aiAnalysis.status === "skipped" && (
                        <div className="rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-xs text-slate-600">
                          {t(
                            "citizen.new.ai_skipped_note",
                            "AI pre-analysis is currently unavailable. Please select the category manually below."
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <CategoryPicker value={category} onChange={setCategory} />

                  <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200/80">
                    <div className="flex items-start sm:items-center gap-2 text-xs text-slate-500">
                      <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5 sm:mt-0" />
                      <span>
                        {t(
                          "citizen.new.step1_info_note",
                          "Only two categories are available for now. You can choose either Road or Garbage related issues."
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!canProceedStep1}
                      onClick={() => setCurrentStep(2)}
                      className="shrink-0 inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-landing-green hover:bg-landing-green-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-semibold text-sm shadow-landing-btn transition-all"
                    >
                      <span>{t("common.continue", "Continue")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Location Map */}
              {currentStep === 2 && (
                <div className="space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-emerald-50/90 border border-emerald-200/90 flex items-center justify-center text-[#16a34a] shadow-2xs shrink-0">
                      <MapPin className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-landing-navy">
                        {t("citizen.new.step2_title", "Where is this issue located?")}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {t(
                          "citizen.new.step2_subtitle",
                          "Pin the exact defect location in Mysuru so the ward inspection team can reach it."
                        )}
                      </p>
                    </div>
                  </div>

                  <LocationPicker
                    lat={lat}
                    lng={lng}
                    locality={locality}
                    pincode={pincode}
                    onChange={handleLocationChange}
                    onBrowserLocationDetected={setBrowserLocation}
                  />

                  <div className="pt-4 flex items-center justify-between border-t border-slate-200/75">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep(1)}
                      className="h-10 px-5 font-display rounded-xl bg-white/90 hover:bg-white border-slate-200/90 shadow-2xs"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      {t("common.back", "Back")}
                    </Button>
                    <button
                      type="button"
                      disabled={!canProceedStep2 || checkingNearby}
                      onClick={handleProceedFromStep2}
                      className="inline-flex items-center justify-center gap-2 px-6 h-10 rounded-xl bg-gradient-to-r from-[#15803d] to-[#16a34a] hover:from-[#166534] hover:to-[#15803d] disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-semibold text-sm shadow-[0_6px_18px_rgba(22,163,74,0.28)] transition-all"
                    >
                      <span>
                        {checkingNearby
                          ? t("common.loading", "Checking...")
                          : t("common.continue", "Continue")}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Photo Capture or Duplicate Prompt */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  {showDuplicatePrompt && nearbyDuplicates.length > 0 ? (
                    <div className="bg-amber-50/85 border border-amber-200 rounded-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-amber-100 border border-amber-200 rounded-xl text-amber-700 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-amber-900">
                            {t("citizen.form.nearby_duplicate_title", "Already Reported Nearby")}
                          </h3>
                          <p className="text-xs text-amber-800 mt-1">
                            {t(
                              "citizen.form.nearby_duplicate_desc",
                              "An open grievance in this category was already filed within 50 meters of your pinned spot."
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Nearby Complaint Card */}
                      <div className="bg-white/95 rounded-xl border border-amber-200/80 p-4 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3">
                          {nearbyDuplicates[0].public_photo_url ? (
                            <img
                              src={nearbyDuplicates[0].public_photo_url}
                              alt="Nearby Defect"
                              className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400">
                              <MapPin className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-display font-bold text-landing-navy capitalize">
                              {t(
                                `categories.${nearbyDuplicates[0].category}`,
                                nearbyDuplicates[0].category
                              )}
                            </div>
                            <span className="inline-block mt-1 text-[10px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                              {nearbyDuplicates[0].distance_bucket === "under_25m"
                                ? "Within 25m"
                                : "25m - 50m away"}
                            </span>
                            <div className="text-xs text-slate-600 mt-1">
                              ▲ {nearbyDuplicates[0].upvotes || 0} citizen support
                            </div>
                          </div>
                        </div>
                      </div>

                      {upvoteError && (
                        <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
                          {upvoteError}
                        </div>
                      )}

                      {/* Duplicate Actions */}
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                        <Button
                          type="button"
                          variant="primary"
                          disabled={upvoting}
                          onClick={() => handleUpvoteDuplicate(nearbyDuplicates[0].opaque_id)}
                          className="flex-1 text-xs font-display rounded-xl"
                        >
                          <ThumbsUp className="w-4 h-4 mr-1.5" />
                          {upvoting
                            ? t("common.loading", "Supporting...")
                            : t("citizen.form.upvote_action_btn", "Same Problem - Add My Support")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleDismissDuplicatePrompt}
                          className="flex-1 text-xs font-display rounded-xl"
                        >
                          {t("citizen.form.different_action_btn", "This is a Different Problem")}
                          <ArrowRight className="w-4 h-4 ml-1.5" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-emerald-50/90 border border-emerald-200/90 flex items-center justify-center text-[#16a34a] shadow-2xs shrink-0">
                          <Camera className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h2 className="font-display text-lg sm:text-xl font-bold text-landing-navy">
                            {t("citizen.new.step3_title", "Upload or Capture Photo Evidence")}
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            {t(
                              "citizen.new.step3_subtitle",
                              "A clear photo is required for municipal verification and dispatch."
                            )}
                          </p>
                        </div>
                      </div>

                      <PhotoCapture
                        file={photoFile}
                        previewUrl={photoPreview}
                        captureMethod={captureMethod}
                        onChange={handlePhotoChange}
                        onClear={handlePhotoClear}
                        onLocationCapture={setBrowserLocation}
                        error={captureSessionError}
                      />

                      <div className="pt-4 flex items-center justify-between border-t border-slate-200/75">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCurrentStep(2)}
                          className="h-10 px-5 font-display rounded-xl bg-white/90 hover:bg-white border-slate-200/90 shadow-2xs"
                        >
                          <ArrowLeft className="w-4 h-4 mr-1.5" />
                          {t("common.back", "Back")}
                        </Button>
                        <button
                          type="button"
                          disabled={!canProceedStep3}
                          onClick={() => setCurrentStep(4)}
                          className="inline-flex items-center justify-center gap-2 px-6 h-10 rounded-xl bg-gradient-to-r from-[#15803d] to-[#16a34a] hover:from-[#166534] hover:to-[#15803d] disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-semibold text-sm shadow-[0_6px_18px_rgba(22,163,74,0.28)] transition-all"
                        >
                          <span>{t("common.continue", "Continue")}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* STEP 4: Review and Submit */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-emerald-50/90 border border-emerald-200/90 flex items-center justify-center text-[#16a34a] shadow-2xs shrink-0">
                      <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-landing-navy">
                        {t("citizen.new.step4_title", "Review & Confirm Report")}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {t(
                          "citizen.new.step4_subtitle",
                          "Please review all the details below before submitting your grievance."
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Category & Location Frosted Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="p-3.5 rounded-2xl bg-slate-50/75 backdrop-blur-md border border-slate-200/85 flex items-center gap-3.5 shadow-2xs">
                      <div className="w-10 h-10 rounded-xl bg-sky-100/80 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
                        <Layers className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs text-slate-500 font-medium block">
                          {t("citizen.new.review_category_label", "Grievance Category")}
                        </span>
                        <div className="font-display font-bold text-landing-navy text-sm truncate">
                          {selectedCategoryLabel || category}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50/75 backdrop-blur-md border border-slate-200/85 flex items-center gap-3.5 shadow-2xs">
                      <div className="w-10 h-10 rounded-full bg-sky-100/80 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
                        <MapPin className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs text-slate-500 font-medium block">
                          {t("citizen.new.review_location_label", "Location")}
                        </span>
                        <div className="font-display font-bold text-landing-navy text-sm truncate">
                          {locality} ({pincode})
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Map Preview & Photo Evidence Split Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                    {lat != null && lng != null && (
                      <div className="sm:col-span-6 rounded-2xl border border-slate-200/85 bg-white/85 overflow-hidden shadow-2xs">
                        <MapView
                          lat={lat}
                          lng={lng}
                          height={212}
                          showExternalLink={false}
                        />
                      </div>
                    )}

                    <div className={`${lat != null && lng != null ? "sm:col-span-6" : "sm:col-span-12"} rounded-2xl bg-slate-50/75 backdrop-blur-md border border-slate-200/85 p-3.5 flex flex-col justify-between gap-2.5 shadow-2xs`}>
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-bold text-landing-navy">
                        <ImageIcon className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
                        <span>{t("citizen.new.photo_label", "Photo Evidence")}</span>
                      </div>

                      {photoPreview ? (
                        <div className="relative h-[162px] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-900">
                          <img
                            src={photoPreview}
                            alt="Preview thumbnail"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setPhotoModalOpen(true)}
                            aria-label={t("citizen.new.review_zoom_photo", "Expand photo preview")}
                            className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-900/65 hover:bg-slate-900/90 text-white backdrop-blur-sm transition-colors"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-[162px] w-full rounded-xl border border-dashed border-slate-200 bg-white/70 flex items-center justify-center text-xs text-slate-400">
                          {t("citizen.new.status_pending", "Pending")}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Coordinates & Capture Mode Strip */}
                  <div className="rounded-2xl bg-slate-50/75 backdrop-blur-md border border-slate-200/85 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-2xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
                        <Crosshair className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-slate-500 block">
                          {t("citizen.new.review_coordinates_label", "Coordinates")}
                        </span>
                        <span className="font-mono text-xs font-semibold text-landing-navy truncate block">
                          {lat != null && lng != null
                            ? `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`
                            : "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 min-w-0 sm:border-l sm:border-slate-200/80 sm:pl-4">
                      <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
                        <Camera className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-slate-500 block">
                          {t("citizen.new.review_captured_from_label", "Captured From")}
                        </span>
                        <span className="font-mono text-xs font-semibold text-landing-navy truncate block">
                          {captureMethod}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Additional Description Frosted Glass Card */}
                  <div className="rounded-2xl bg-slate-50/75 backdrop-blur-md border border-slate-200/85 p-4 space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="complaint-desc"
                        className="inline-flex items-center gap-2 font-display text-xs sm:text-sm font-bold text-landing-navy"
                      >
                        <span className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <span>{t("citizen.new.desc_label", "Additional Description (Optional)")}</span>
                      </label>
                      <span className="text-[11px] font-mono text-slate-400">
                        {description.length}/500
                      </span>
                    </div>
                    <textarea
                      id="complaint-desc"
                      rows={3}
                      maxLength={500}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t(
                        "citizen.new.desc_placeholder",
                        "Add landmark hints, depth of pothole, or any extra details..."
                      )}
                      className="w-full px-3.5 py-2.5 bg-white/95 border border-slate-200/90 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600"
                    />
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{submitError}</span>
                      </div>
                      {submitErrorCode && submitErrorCode !== "EVIDENCE_REJECTION_LIMIT" && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoFile(null);
                            setPhotoPreview(null);
                            setSubmitError(null);
                            setSubmitErrorCode(null);
                            setCaptureSessionId(null);
                            setCurrentStep(3);
                          }}
                          className="shrink-0 self-start sm:self-center px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 font-semibold text-xs transition-colors"
                        >
                          {t("citizen.new.retake_step3_btn", "Retake Photo")}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="pt-4 flex items-center justify-between border-t border-slate-200/75">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => setCurrentStep(3)}
                      className="h-10 px-5 font-display rounded-xl bg-white/90 hover:bg-white border-slate-200/90 shadow-2xs"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      {t("common.back", "Back")}
                    </Button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 h-10 rounded-xl bg-gradient-to-r from-[#15803d] to-[#16a34a] hover:from-[#166534] hover:to-[#15803d] disabled:opacity-50 text-white font-display font-semibold text-sm shadow-[0_6px_18px_rgba(22,163,74,0.3)] transition-all"
                    >
                      <Send className={`w-4 h-4 ${submitting ? "animate-pulse" : ""}`} />
                      <span>
                        {submitting
                          ? t("common.submitting", "Lodging Grievance...")
                          : t("citizen.new.submit_btn", "Submit Grievance")}
                      </span>
                    </button>
                  </div>

                  {photoModalOpen && photoPreview && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label={t("citizen.new.photo_label", "Photo Evidence")}
                      onClick={() => setPhotoModalOpen(false)}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-3xl w-full rounded-2xl bg-slate-900 p-2 shadow-2xl border border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() => setPhotoModalOpen(false)}
                          aria-label={t("citizen.new.review_close_preview", "Close photo preview")}
                          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-950/80 hover:bg-slate-950 text-white transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                        <img
                          src={photoPreview}
                          alt="Full evidence preview"
                          className="max-h-[82vh] w-full object-contain rounded-xl"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>

          {/* Right Contextual Sidebar (4 cols) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* Assigned MCC Division Card */}
            <div className="glass-panel rounded-2xl border border-white/95 p-5 shadow-[0_10px_28px_rgba(15,42,92,0.06)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-600 shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-landing-navy truncate">
                    {t("citizen.new.assigned_div_title", "Assigned MCC Division")}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {assignedDepartment.name}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200/80 px-2.5 py-1 rounded-full shrink-0">
                {assignedDepartment.code}
              </span>
            </div>

            {/* Filing Summary Card */}
            <div className="glass-panel rounded-2xl border border-white/95 p-5 shadow-[0_10px_28px_rgba(15,42,92,0.06)] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/75 pb-3">
                <h3 className="font-display font-bold text-base text-landing-navy">
                  {t("citizen.new.dispatch_summary_title", "Filing Summary")}
                </h3>
                <span className="font-mono text-[11px] font-bold text-slate-600 bg-slate-100/90 px-2.5 py-1 rounded-full border border-slate-200/80">
                  {t("citizen.new.step_badge", {
                    current: currentStep,
                    defaultValue: `STEP ${currentStep} OF 4`,
                  })}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-2 font-medium">
                    <FileText className="w-4 h-4 text-slate-400" />
                    {t("citizen.new.step_category", "Category")}
                  </span>
                  {selectedCategoryLabel ? (
                    <span className="font-display font-bold text-landing-navy text-right">
                      {selectedCategoryLabel}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold border border-slate-200/70">
                      {t("citizen.new.status_pending", "Pending")}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-2 font-medium">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {t("citizen.new.step_location", "Location")}
                  </span>
                  {locality ? (
                    <span className="font-display font-bold text-landing-navy text-right truncate max-w-[175px]">
                      {`${locality} (${pincode || "..."})`}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold border border-slate-200/70">
                      {t("citizen.new.status_pending", "Pending")}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-2 font-medium">
                    <Camera className="w-4 h-4 text-slate-400" />
                    {t("citizen.new.step_photo", "Photo")}
                  </span>
                  {photoFile ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      {t("citizen.new.status_attached", "Attached")}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold border border-slate-200/70">
                      {t("citizen.new.status_pending", "Pending")}
                    </span>
                  )}
                </div>
              </div>

              {/* Jurisdiction Confirmation Strip when coordinates are verified inside Mysuru */}
              {lat != null && lng != null && isInsideMysuruBoundary(lat, lng) && (
                <div className="p-3.5 bg-emerald-50/95 border border-emerald-200/90 rounded-xl flex items-start gap-2.5 shadow-2xs">
                  <ShieldCheck className="w-5 h-5 text-[#16a34a] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-xs text-emerald-900 leading-snug">
                      {t(
                        "citizen.new.jurisdiction_ok",
                        "Location Confirmed inside MCC Statutory Jurisdiction"
                      )}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-700 mt-1">
                      {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Tips for a Better Complaint Card */}
            <div className="glass-panel bg-gradient-to-br from-emerald-50/85 via-white/85 to-amber-50/75 rounded-2xl border border-emerald-200/75 p-5 shadow-[0_10px_28px_rgba(15,42,92,0.05)] space-y-3.5">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                <h3 className="font-display font-bold text-sm text-landing-navy">
                  {t("citizen.new.tips_title", "Tips for a Better Complaint")}
                </h3>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-landing-green shrink-0 mt-0.5" />
                  <span>
                    {t("citizen.new.tip_1", "Choose the correct category (Road or Garbage).")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-landing-green shrink-0 mt-0.5" />
                  <span>
                    {t(
                      "citizen.new.tip_2",
                      "Provide the exact location (landmark, ward, etc.)."
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-landing-green shrink-0 mt-0.5" />
                  <span>
                    {t("citizen.new.tip_3", "Upload clear and recent photos.")}
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
