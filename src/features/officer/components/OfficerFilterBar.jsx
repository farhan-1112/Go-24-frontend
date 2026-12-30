import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, RotateCcw, X } from "lucide-react";

export function OfficerFilterBar({
  filters,
  onFilterChange,
  onResetFilters,
}) {
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState(filters.q || "");

  // Sync local input when filters are externally reset
  useEffect(() => {
    setSearchInput(filters.q || "");
  }, [filters.q]);

  // Debounce keyword search so rapid typing does not fire redundant requests
  useEffect(() => {
    const currentQ = filters.q || "";
    if (searchInput === currentQ) return undefined;
    const timer = setTimeout(() => {
      onFilterChange({ q: searchInput.trim() });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.q, onFilterChange]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    onFilterChange({ [name]: value });
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onFilterChange({ q: searchInput.trim() });
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    if (filters.q) {
      onFilterChange({ q: "" });
    }
  };

  return (
    <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-white/90 shadow-[0_6px_22px_rgba(15,42,92,0.04)] space-y-4">
      {/* Row 1: Search, Sort & Reset (uniform h-10 alignment) */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative w-full md:max-w-md flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={t("officer.filters.search_placeholder", "Search tracking ID or keywords...")}
            className="w-full h-10 pl-10 pr-9 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 focus:border-blue-500 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <label
              htmlFor="sort_by"
              className="text-xs font-display font-semibold text-slate-500 whitespace-nowrap"
            >
              {t("officer.filters.sort_by", "Sort by")}
            </label>
            <select
              id="sort_by"
              name="sort_by"
              value={filters.sort_by || "newest"}
              onChange={handleInputChange}
              className="w-full sm:w-auto h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-landing-navy focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              <option value="newest">{t("officer.sort.newest", "Newest First")}</option>
              <option value="oldest">{t("officer.sort.oldest", "Oldest First")}</option>
              <option value="upvotes">{t("officer.sort.upvotes", "Most Upvoted")}</option>
              <option value="severity">{t("officer.sort.severity", "Severity")}</option>
              <option value="trust_desc">{t("officer.sort.trust_desc", "Highest Trust")}</option>
              <option value="trust_asc">{t("officer.sort.trust_asc", "Lowest Trust")}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              onResetFilters();
            }}
            className="h-10 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-display font-semibold text-slate-700 hover:text-landing-navy transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t("officer.filters.reset", "Reset Filters")}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Balanced 6-column filter grid (uniform label + h-9 height) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3.5 border-t border-slate-200/70">
        {/* Status */}
        <div>
          <label
            htmlFor="filter_status"
            className="block text-[11px] font-display font-semibold text-slate-600 mb-1"
          >
            {t("officer.filters.status", "Status")}
          </label>
          <select
            id="filter_status"
            name="status"
            value={filters.status || ""}
            onChange={handleInputChange}
            className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            <option value="">{t("officer.filters.all_statuses", "All Statuses")}</option>
            <option value="submitted">{t("status.submitted", "Submitted")}</option>
            <option value="under_review">{t("status.under_review", "Under Review")}</option>
            <option value="in_progress">{t("status.in_progress", "In Progress")}</option>
            <option value="resolved">{t("status.resolved", "Resolved")}</option>
            <option value="reopened">{t("status.reopened", "Reopened")}</option>
            <option value="closed">{t("status.closed", "Closed")}</option>
            <option value="rejected">{t("status.rejected", "Rejected")}</option>
          </select>
        </div>

        {/* Trust Band */}
        <div>
          <label
            htmlFor="filter_trust_band"
            className="block text-[11px] font-display font-semibold text-slate-600 mb-1"
          >
            {t("officer.filters.trust_band", "Evidence Trust")}
          </label>
          <select
            id="filter_trust_band"
            name="trust_band"
            value={filters.trust_band || ""}
            onChange={handleInputChange}
            className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            <option value="">{t("officer.filters.all_trust", "All Bands")}</option>
            <option value="high">{t("officer.trust.high", "High (≥70)")}</option>
            <option value="medium">{t("officer.trust.medium", "Medium (40-69)")}</option>
            <option value="low">{t("officer.trust.low", "Low (<40)")}</option>
          </select>
        </div>

        {/* Severity */}
        <div>
          <label
            htmlFor="filter_severity"
            className="block text-[11px] font-display font-semibold text-slate-600 mb-1"
          >
            {t("officer.filters.severity", "Severity")}
          </label>
          <select
            id="filter_severity"
            name="severity"
            value={filters.severity || ""}
            onChange={handleInputChange}
            className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            <option value="">{t("officer.filters.all_severity", "All Severities")}</option>
            <option value="high">{t("officer.severity.high", "High")}</option>
            <option value="medium">{t("officer.severity.medium", "Medium")}</option>
            <option value="low">{t("officer.severity.low", "Low")}</option>
            <option value="pending">{t("officer.severity.pending", "Pending")}</option>
          </select>
        </div>

        {/* Category Mismatch Checkbox (aligned label + h-9) */}
        <div>
          <span className="block text-[11px] font-display font-semibold text-slate-600 mb-1">
            AI Flag
          </span>
          <label className="w-full h-9 flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl px-2.5 hover:bg-slate-50 transition-colors">
            <input
              type="checkbox"
              name="category_mismatch"
              checked={Boolean(filters.category_mismatch)}
              onChange={(e) => onFilterChange({ category_mismatch: e.target.checked ? true : "" })}
              className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 shrink-0"
            />
            <span className="truncate">{t("officer.filters.category_mismatch", "Mismatch only")}</span>
          </label>
        </div>

        {/* IST From Date */}
        <div>
          <label
            htmlFor="from_date"
            className="block text-[11px] font-display font-semibold text-slate-600 mb-1"
          >
            {t("officer.filters.from_date", "From Date (IST)")}
          </label>
          <input
            type="date"
            id="from_date"
            name="from_date"
            value={filters.from_date || ""}
            onChange={handleInputChange}
            className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          />
        </div>

        {/* IST To Date */}
        <div>
          <label
            htmlFor="to_date"
            className="block text-[11px] font-display font-semibold text-slate-600 mb-1"
          >
            {t("officer.filters.to_date", "To Date (IST)")}
          </label>
          <input
            type="date"
            id="to_date"
            name="to_date"
            value={filters.to_date || ""}
            onChange={handleInputChange}
            className="w-full h-9 px-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
