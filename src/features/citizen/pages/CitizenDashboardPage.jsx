import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Plus,
  PlusCircle,
  Search,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  MapPin,
  Wrench,
  Trash2,
  FileText,
  Headphones,
  ArrowRight,
  Copy,
  Check,
  LayoutGrid,
  Table2,
  Bell,
} from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { ComplaintCard } from "../components/ComplaintCard";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { DashboardCharts } from "../components/DashboardCharts";
import { citizenApi } from "../api/citizenApi";
import { useAuth } from "../../../hooks/useAuth";
import { HERO_IMAGE_SRC } from "../../../assets/landing/LandingMedia";
import { formatIstDate, formatIstTime, parseUtcDate } from "../../../utils/dateTime";

const STATUS_TABS = [
  { id: "all", labelKey: "status.all", fallback: "All" },
  { id: "submitted", labelKey: "status.submitted", fallback: "Submitted" },
  { id: "under_review", labelKey: "status.under_review", fallback: "Under Review" },
  { id: "in_progress", labelKey: "status.in_progress", fallback: "In Progress" },
  { id: "resolved", labelKey: "status.resolved", fallback: "Resolved" },
  { id: "closed", labelKey: "status.closed", fallback: "Closed" },
];

function resolveCitizenDisplayName(user, fallbackLabel) {
  const explicitName = user?.name?.trim() || user?.full_name?.trim();
  if (explicitName) return explicitName;

  if (user?.email) {
    const localPart = user.email.split("@")[0].replace(/[._-]+/g, " ").trim();
    if (localPart) {
      return localPart.replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
  }
  return fallbackLabel;
}

function formatTableDateParts(isoString) {
  const d = parseUtcDate(isoString);
  if (!d) return { date: "—", time: "" };
  return {
    date: formatIstDate(d, {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    }),
    time: formatIstTime(d),
  };
}

export function CitizenDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const searchInputRef = useRef(null);
  const trackInputRef = useRef(null);
  const complaintsSectionRef = useRef(null);

  const [complaints, setComplaints] = useState([]);
  const [allComplaintsSnapshot, setAllComplaintsSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filters, Search, Sort & View Mode
  const [statusFilter, setStatusFilter] = useState("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [viewMode, setViewMode] = useState("table");
  const [activeSidebarSection, setActiveSidebarSection] = useState("overview");
  const [copiedId, setCopiedId] = useState(null);

  // Quick Track Form
  const [trackIdInput, setTrackIdInput] = useState("");
  const [trackError, setTrackError] = useState("");

  const [page] = useState(1);
  const pageSize = 20;

  const citizenName = resolveCitizenDisplayName(user, t("citizen.dashboard.welcome", "Citizen"));

  const fetchComplaints = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const params = { page, page_size: pageSize };
        if (statusFilter && statusFilter !== "all") {
          params.status = statusFilter;
        }

        const res = await citizenApi.listMyComplaints(params);
        const items = res.items || [];
        setComplaints(items);

        if (!statusFilter || statusFilter === "all") {
          setAllComplaintsSnapshot(items);
        }
      } catch (err) {
        console.error("Failed to load citizen complaints:", err);
        if (!isBackground) {
          setError(err?.response?.data?.message || err?.message || "Failed to load complaints");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, statusFilter]
  );

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Polling every 30 seconds (pauses when document is hidden)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchComplaints(true);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchComplaints]);

  const scrollToComplaints = () => {
    complaintsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectOverview = () => {
    setActiveSidebarSection("overview");
    setUnreadOnly(false);
    setStatusFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectComplaints = () => {
    setActiveSidebarSection("complaints");
    setUnreadOnly(false);
    setStatusFilter("all");
    scrollToComplaints();
  };

  const handleSelectTrack = () => {
    setActiveSidebarSection("track");
    if (trackInputRef.current) {
      trackInputRef.current.focus();
      trackInputRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleSelectUnread = () => {
    setActiveSidebarSection("updates");
    setStatusFilter("all");
    setUnreadOnly(true);
    scrollToComplaints();
  };

  const handleQuickTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackIdInput.trim().toUpperCase();
    if (!cleaned) {
      setTrackError(t("citizen.dashboard.track_error_empty", "Please enter your Go-24 Tracking ID."));
      trackInputRef.current?.focus();
      return;
    }
    setTrackError("");
    navigate(`/citizen/complaints/${encodeURIComponent(cleaned)}`);
  };

  const handleCopyId = (trackingId) => {
    if (!navigator.clipboard || !trackingId) return;
    navigator.clipboard.writeText(trackingId).then(() => {
      setCopiedId(trackingId);
      setTimeout(() => setCopiedId((prev) => (prev === trackingId ? null : prev)), 1800);
    });
  };

  // Client-side search, unread filter & sorting
  const filteredComplaints = useMemo(() => {
    return complaints
      .filter((c) => {
        if (unreadOnly && !c.has_unread_update) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          c.tracking_id?.toLowerCase().includes(q) ||
          c.locality?.toLowerCase().includes(q) ||
          c.category?.toLowerCase().includes(q) ||
          c.pincode?.includes(q) ||
          c.description?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "oldest") {
          return (parseUtcDate(a.created_at) || 0) - (parseUtcDate(b.created_at) || 0);
        }
        if (sortBy === "upvotes") {
          return (b.upvotes ?? b.upvote_count ?? 0) - (a.upvotes ?? a.upvote_count ?? 0);
        }
        return (parseUtcDate(b.created_at) || 0) - (parseUtcDate(a.created_at) || 0);
      });
  }, [complaints, unreadOnly, searchQuery, sortBy]);

  // Analytics source computed truthfully from unfiltered snapshot when available
  const analyticsSource = allComplaintsSnapshot || complaints;
  const unreadCount = analyticsSource.filter((c) => c.has_unread_update).length;

  const getCategoryMeta = (category) => {
    if (category === "pothole") {
      return {
        label: t("categories.pothole", "Roads & Potholes"),
        Icon: Wrench,
        chipClass: "bg-sky-50 text-sky-800 border-sky-200",
        iconColor: "text-sky-600",
      };
    }
    if (category === "garbage") {
      return {
        label: t("categories.garbage", "Solid Waste & Sanitation"),
        Icon: Trash2,
        chipClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
        iconColor: "text-emerald-600",
      };
    }
    return {
      label: category || t("common.other", "Civic Issue"),
      Icon: FileText,
      chipClass: "bg-slate-100 text-slate-700 border-slate-200",
      iconColor: "text-slate-600",
    };
  };

  return (
    <div className="relative min-h-screen bg-[linear-gradient(155deg,#EAF2FC_0%,#F6FAFE_45%,#EDF7F1_100%)] overflow-x-clip">
      {/* Subtle Ambient Aura Blobs for Frosted Glass Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[460px] h-[460px] rounded-full bg-sky-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[45%] -left-24 w-[420px] h-[420px] rounded-full bg-emerald-200/30 blur-3xl"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col lg:flex-row gap-6">
        {/* Left Glassmorphic Sidebar Rail (Desktop >= lg) */}
        <DashboardSidebar
          citizenName={citizenName}
          unreadCount={unreadCount}
          activeSection={activeSidebarSection}
          onSelectOverview={handleSelectOverview}
          onSelectComplaints={handleSelectComplaints}
          onSelectTrack={handleSelectTrack}
          onSelectUnread={handleSelectUnread}
        />

        {/* Right Main Content Column */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Compact Mobile Quick Nav (< lg) */}
          <nav
            aria-label={t("citizen.dashboard.quick_actions_title", "Quick Actions")}
            className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              onClick={handleSelectOverview}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-display font-semibold transition-colors ${
                activeSidebarSection === "overview"
                  ? "bg-landing-green text-white shadow-landing-btn"
                  : "glass-panel text-slate-700 border border-white/90"
              }`}
            >
              {t("citizen.dashboard.nav_dashboard", "Dashboard")}
            </button>
            <Link
              to="/citizen/complaints/new"
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-semibold glass-panel text-landing-navy border border-white/90"
            >
              <PlusCircle className="w-3.5 h-3.5 text-landing-green" />
              {t("citizen.dashboard.nav_register", "Register Complaint")}
            </Link>
            <button
              type="button"
              onClick={handleSelectComplaints}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-display font-semibold transition-colors ${
                activeSidebarSection === "complaints"
                  ? "bg-landing-green text-white shadow-landing-btn"
                  : "glass-panel text-slate-700 border border-white/90"
              }`}
            >
              {t("citizen.dashboard.nav_my_complaints", "My Complaints")}
            </button>
            <button
              type="button"
              onClick={handleSelectTrack}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-display font-semibold transition-colors ${
                activeSidebarSection === "track"
                  ? "bg-landing-green text-white shadow-landing-btn"
                  : "glass-panel text-slate-700 border border-white/90"
              }`}
            >
              {t("citizen.dashboard.nav_track", "Track Complaint")}
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleSelectUnread}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-semibold bg-rose-50 text-rose-700 border border-rose-200"
              >
                <Bell className="w-3.5 h-3.5" />
                {t("citizen.dashboard.nav_updates", "Updates")} ({unreadCount})
              </button>
            )}
          </nav>

          {/* 1. Navy & Golden Mysuru Palace Welcome Banner */}
          <section className="relative overflow-hidden rounded-3xl bg-[#0A2C5A] text-white shadow-[0_18px_46px_rgba(10,44,90,0.22)] border border-white/20">
            {HERO_IMAGE_SRC && (
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-y-0 right-0 w-[56%] pointer-events-none select-none"
              >
                <img
                  src={HERO_IMAGE_SRC}
                  alt=""
                  className="w-full h-full object-cover object-center opacity-95"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0A2C5A] via-[#0A2C5A]/45 to-transparent" />
              </div>
            )}

            <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[linear-gradient(90deg,rgba(10,44,90,0.98)_0%,rgba(10,44,90,0.86)_44%,rgba(10,44,90,0.18)_78%,rgba(10,44,90,0.08)_100%)]">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-mono font-semibold text-sky-200 mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{t("citizen.dashboard.city_tag", "Mysuru City Corporation (MCC)")}</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-white">
                  {t("citizen.dashboard.welcome_back_prefix", "Welcome back,")} {citizenName}!
                </h1>
                <p className="text-sm text-sky-100/90 mt-1.5 leading-relaxed">
                  {t(
                    "citizen.dashboard.banner_desc",
                    "Track, manage and report civic issues across Mysuru with Go-24."
                  )}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/citizen/complaints/new"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-landing-green hover:bg-landing-green-hover text-white text-xs sm:text-sm font-display font-semibold shadow-landing-btn transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    {t("citizen.dashboard.new_btn", "Register New Complaint")}
                  </Link>
                  <button
                    type="button"
                    onClick={handleSelectTrack}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-display font-semibold transition-all"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {t("citizen.dashboard.quick_track_btn", "Quick Track ID")}
                  </button>
                </div>
              </div>

              {/* Right Motto Pill over Palace Glow */}
              <div className="hidden md:flex flex-col items-end text-right self-start sm:self-center">
                <div className="px-4 py-2.5 rounded-2xl bg-[#0A2C5A]/75 backdrop-blur-md border border-white/25 shadow-lg">
                  <p className="font-display font-bold text-sm text-white leading-snug">
                    {t("citizen.dashboard.banner_tagline", "A Better Mysuru for Everyone")}
                  </p>
                  <p className="text-[11px] font-mono text-emerald-300 mt-0.5">
                    Ward 01 – 65 • Go-24 Portal
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Real Analytics Charts (Donut Overview + Category Breakdown) */}
          <DashboardCharts complaints={analyticsSource} />

          {/* 4. Recent Grievances Glass Panel (Table & Cards Switcher) */}
          <section
            id="complaints-section"
            ref={complaintsSectionRef}
            className="glass-panel rounded-3xl border border-white/95 shadow-[0_12px_36px_rgba(15,42,92,0.06)] p-5 space-y-4"
          >
            {/* Panel Header + View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base sm:text-lg font-display font-bold text-landing-navy">
                  {t("citizen.dashboard.recent_title", "Recent Grievances")}
                </h2>
                {unreadOnly && (
                  <button
                    type="button"
                    onClick={() => setUnreadOnly(false)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition-colors"
                  >
                    <span>{t("citizen.dashboard.nav_updates", "Updates")}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* Table | Cards Toggle */}
                <div
                  role="group"
                  aria-label="View mode"
                  className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/80"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display font-semibold transition-all ${
                      viewMode === "table"
                        ? "bg-white text-landing-navy shadow-sm"
                        : "text-slate-600 hover:text-landing-navy"
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    {t("citizen.dashboard.view_table", "Table")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("cards")}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display font-semibold transition-all ${
                      viewMode === "cards"
                        ? "bg-white text-landing-navy shadow-sm"
                        : "text-slate-600 hover:text-landing-navy"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    {t("citizen.dashboard.view_cards", "Cards")}
                  </button>
                </div>

                {(statusFilter !== "all" || searchQuery || unreadOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all");
                      setSearchQuery("");
                      setUnreadOnly(false);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-display font-semibold text-landing-navy hover:text-landing-green px-2 py-1"
                  >
                    {t("citizen.dashboard.view_all", "View All")}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Search, Sort & Status Tabs Bar */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-10" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(
                      "citizen.dashboard.search_placeholder",
                      "Search by Tracking ID, locality, pincode, or category..."
                    )}
                    className="w-full h-10 pl-10 pr-4 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-slate-900 placeholder:text-slate-400 shadow-sm"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 h-10 shadow-sm">
                    <span className="text-[11px] font-mono text-slate-400 uppercase hidden sm:inline">
                      {t("common.sort", "Sort")}:
                    </span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label={t("common.sort", "Sort")}
                      className="text-xs font-medium text-slate-700 bg-transparent border-0 focus:outline-none cursor-pointer pr-1"
                    >
                      <option value="recent">{t("citizen.dashboard.sort_recent", "Most Recent")}</option>
                      <option value="oldest">{t("citizen.dashboard.sort_oldest", "Oldest First")}</option>
                      <option value="upvotes">{t("citizen.dashboard.sort_upvotes", "Most Upvoted")}</option>
                    </select>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fetchComplaints(true)}
                    disabled={refreshing}
                    className="h-10 rounded-xl bg-white border-slate-200 text-slate-700 hover:text-landing-navy"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
                    {t("common.refresh", "Refresh")}
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto bg-slate-100/80 p-1 rounded-xl border border-slate-200/70 w-full sm:w-fit">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-display font-semibold whitespace-nowrap transition-all ${
                      statusFilter === tab.id
                        ? "bg-white text-landing-navy shadow-sm"
                        : "text-slate-600 hover:text-landing-navy"
                    }`}
                  >
                    {t(tab.labelKey, tab.fallback)}
                  </button>
                ))}
              </div>
            </div>

            {/* Data States */}
            {loading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-14 rounded-2xl bg-white/80 border border-slate-100 animate-pulse"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="p-8 bg-rose-50/80 border border-rose-200 rounded-2xl text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
                <p className="text-sm font-semibold text-rose-900">{error}</p>
                <Button variant="secondary" size="sm" onClick={() => fetchComplaints(false)}>
                  {t("common.retry", "Retry")}
                </Button>
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="py-14 px-4 rounded-2xl bg-white/70 border border-dashed border-slate-300 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-landing-green flex items-center justify-center mx-auto border border-emerald-200">
                  <FolderOpen className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-landing-navy">
                    {t("citizen.dashboard.empty_title", "No civic grievances found")}
                  </h3>
                  <p className="text-xs sm:text-sm text-landing-muted mt-1 max-w-md mx-auto">
                    {t(
                      "citizen.dashboard.empty_desc",
                      "You haven't reported any civic issues yet, or no reports match your current filter."
                    )}
                  </p>
                </div>
                <Link
                  to="/citizen/complaints/new"
                  className="inline-flex items-center px-5 py-2.5 bg-landing-green hover:bg-landing-green-hover text-white text-xs sm:text-sm font-display font-semibold rounded-xl shadow-landing-btn transition-colors"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  {t("citizen.dashboard.new_btn", "Register New Complaint")}
                </Link>
              </div>
            ) : viewMode === "table" ? (
              <div className="overflow-x-auto rounded-2xl bg-white/95 border border-slate-200/80 shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead className="hidden lg:table-header-group bg-slate-50/90 border-b border-slate-200/80">
                    <tr className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-2">{t("table.tracking_id", "Tracking ID")}</th>
                      <th className="py-3 px-2">{t("table.issue", "Issue / Title")}</th>
                      <th className="py-3 px-2">{t("table.category", "Category")}</th>
                      <th className="py-3 px-2">{t("table.location", "Location")}</th>
                      <th className="py-3 px-2">{t("table.status", "Status")}</th>
                      <th className="py-3 px-2">{t("table.updated_on", "Updated On")}</th>
                      <th className="py-3 px-2 text-right">{t("citizen.dashboard.action_col", "Action")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredComplaints.map((complaint) => {
                      const cat = getCategoryMeta(complaint.category);
                      const CatIcon = cat.Icon;
                      const updatedParts = formatTableDateParts(
                        complaint.updated_at || complaint.created_at
                      );
                      return (
                        <tr
                          key={complaint.tracking_id}
                          className="block lg:table-row hover:bg-sky-50/45 transition-colors p-4 lg:p-0"
                        >
                          {/* Tracking ID + Optional NEW UPDATE */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap mb-2 lg:mb-0">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <Link
                                  to={`/citizen/complaints/${complaint.tracking_id}`}
                                  className="font-mono font-bold text-xs text-landing-navy hover:text-landing-green hover:underline"
                                >
                                  {complaint.tracking_id}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleCopyId(complaint.tracking_id)}
                                  title={t("common.copy_id", "Copy Tracking ID")}
                                  aria-label={t("common.copy_id", "Copy Tracking ID")}
                                  className="p-0.5 rounded-md text-slate-400 hover:text-landing-navy hover:bg-slate-100 transition-colors shrink-0"
                                >
                                  {copiedId === complaint.tracking_id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                              {complaint.has_unread_update && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-landing-green text-white text-[10px] font-display font-bold tracking-wide shadow-sm">
                                  {t("citizen.dashboard.new_update", "NEW UPDATE")}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Issue / Title */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 mb-2 lg:mb-0">
                            <Link
                              to={`/citizen/complaints/${complaint.tracking_id}`}
                              className="font-display font-semibold text-slate-900 hover:text-landing-navy block truncate lg:max-w-[115px]"
                              title={complaint.locality || cat.label}
                            >
                              {complaint.locality || cat.label}
                            </Link>
                          </td>

                          {/* Category Chip */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap mb-2 lg:mb-0">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${cat.chipClass}`}
                            >
                              <CatIcon className={`w-3.5 h-3.5 shrink-0 ${cat.iconColor}`} />
                              <span>{cat.label}</span>
                            </span>
                          </td>

                          {/* Location */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap text-slate-600 mb-2 lg:mb-0">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate lg:max-w-[96px]" title={complaint.locality || "Mysuru"}>
                                {complaint.locality || "Mysuru"}
                              </span>
                            </span>
                          </td>

                          {/* Status */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap mb-2 lg:mb-0">
                            <Badge variant={complaint.status}>
                              {t(`status.${complaint.status}`, complaint.status)}
                            </Badge>
                          </td>

                          {/* Updated On */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap text-slate-500 mb-2.5 lg:mb-0">
                            <div className="flex lg:flex-col items-center lg:items-start gap-1.5 lg:gap-0 text-[11px] font-mono leading-tight">
                              <span className="text-slate-600">{updatedParts.date}</span>
                              {updatedParts.time && (
                                <span className="text-[10px] text-slate-400">{updatedParts.time}</span>
                              )}
                            </div>
                          </td>

                          {/* Action: View Complaint */}
                          <td className="block lg:table-cell lg:py-3 lg:px-2 whitespace-nowrap lg:text-right">
                            <Link
                              to={`/citizen/complaints/${complaint.tracking_id}`}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-landing-navy hover:bg-landing-navy-hover text-white text-[11px] font-display font-semibold transition-colors shadow-xs"
                            >
                              <span>{t("citizen.dashboard.view_complaint_btn", "View Complaint")}</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredComplaints.map((complaint) => (
                  <ComplaintCard key={complaint.tracking_id} complaint={complaint} />
                ))}
              </div>
            )}
          </section>

          {/* 5. Bottom 2-Card Row: Track Your Complaint | Citizen Support */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Track Your Complaint */}
            <div className="glass-panel rounded-3xl border border-white/95 shadow-[0_12px_36px_rgba(15,42,92,0.06)] p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-bold text-landing-navy">
                  {t("citizen.dashboard.track_box_title", "Track Your Complaint")}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {t("citizen.dashboard.quick_track_desc", "Check status using your Tracking ID")}
                </p>
              </div>

              <form onSubmit={handleQuickTrackSubmit} className="space-y-3">
                <div>
                  <label htmlFor="track-complaint-input" className="sr-only">
                    {t("citizen.dashboard.track_box_title", "Track Your Complaint")}
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-10" />
                    <input
                      id="track-complaint-input"
                      ref={trackInputRef}
                      type="text"
                      value={trackIdInput}
                      onChange={(e) => {
                        setTrackIdInput(e.target.value);
                        if (trackError) setTrackError("");
                      }}
                      placeholder={t(
                        "citizen.dashboard.track_box_placeholder",
                        "Enter Tracking ID (e.g., GO24-MYS-FBFA2N)"
                      )}
                      className="w-full h-11 pl-10 pr-4 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-landing-green text-slate-900 placeholder:text-slate-400 shadow-sm font-mono"
                    />
                  </div>
                  {trackError && (
                    <p role="alert" className="text-xs text-rose-600 font-medium mt-1.5">
                      {trackError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-landing-green hover:bg-landing-green-hover text-white text-sm font-display font-semibold shadow-landing-btn transition-all"
                >
                  <span>{t("citizen.dashboard.track_now_btn", "Track Now")}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Citizen Support */}
            <div className="glass-panel rounded-3xl border border-white/95 shadow-[0_12px_36px_rgba(15,42,92,0.06)] p-5 flex flex-col justify-between gap-4">
              <h2 className="text-base font-display font-bold text-landing-navy">
                {t("citizen.dashboard.support_title", "Citizen Support")}
              </h2>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-sky-100/90 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-display font-bold text-landing-navy">
                    {t("citizen.dashboard.support_need_help", "Need Help?")}
                  </p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">
                    Call{" "}
                    <a
                      href="tel:18004255000"
                      className="text-landing-green hover:underline font-mono"
                    >
                      1800-425-5000
                    </a>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t("citizen.dashboard.support_helpline_label", "(MCC Helpline - 24x7 Toll-Free)")}
                  </p>
                </div>
              </div>

              <Link
                to="/privacy"
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-xs sm:text-sm font-display font-semibold text-landing-navy shadow-sm transition-colors"
              >
                <span>{t("citizen.dashboard.support_privacy_btn", "Privacy & Data Policy")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
