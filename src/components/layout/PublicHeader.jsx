import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, X, LayoutDashboard, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { Logo } from "../brand/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NavUserChip } from "./NavUserChip";
import { Container } from "../landing/ui/Container";
import { cn } from "../../lib/utils";

function getDashboardPath(role) {
  if (role === "officer") return "/officer/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/citizen/dashboard";
}

export function PublicHeader() {
  const { t } = useTranslation();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleBtnRef = useRef(null);
  const drawerRef = useRef(null);

  const dashboardPath = getDashboardPath(user?.role);

  // Close mobile drawer automatically on route or hash navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Accessible keyboard handling: Escape closes and restores toggle focus; Tab traps inside drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        toggleBtnRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate("/");
  };

  const handleAnchorNav = (e, targetId) => {
    setMobileMenuOpen(false);
    if (location.pathname === "/") {
      e.preventDefault();
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        window.history.replaceState(null, "", `/#${targetId}`);
      }
    }
  };

  const isHomeActive = location.pathname === "/" && !location.hash;

  const navLinkClass = (active = false) =>
    cn(
      "text-sm font-display transition-all duration-150 px-3.5 py-1.5 rounded-full whitespace-nowrap min-h-[38px] inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]",
      active
        ? "bg-white text-[#0F2A5C] font-semibold shadow-[0_2px_8px_rgba(15,42,92,0.10)] ring-1 ring-slate-200/80"
        : "text-slate-600 font-medium hover:text-[#0F2A5C] hover:bg-white/70"
    );

  const mobileNavLinkClass =
    "flex items-center justify-between w-full px-3.5 py-2.5 min-h-[44px] text-sm font-display font-medium text-slate-700 hover:bg-blue-50/70 hover:text-[#0F2A5C] rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]";

  const dashboardNavLabel =
    user?.role === "officer"
      ? t("landing.nav.officer_dashboard", "Officer Dashboard")
      : user?.role === "admin"
        ? t("landing.nav.admin_dashboard", "Admin Dashboard")
        : t("nav.dashboard");

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75 border-b border-slate-200/80 shadow-[0_6px_24px_-6px_rgba(15,42,92,0.08)]">
      {/* Signature Mysuru MCC gradient accent hairline */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-gradient-to-r from-[#0F2A5C] via-[#2563EB] to-[#059669]"
      />

      <Container>
        <div className="h-[72px] flex items-center justify-between gap-3">
          {/* Left: Brand logo + MCC badge + compact platform tagline */}
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-2.5">
              <Logo size="md" asLink to="/" />
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-50/90 border border-amber-200/90 text-amber-800 font-display text-[10px] font-bold tracking-wider uppercase shadow-2xs shrink-0">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"
                />
                MYSURU MCC
              </span>
            </div>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 leading-none -mt-1 truncate">
              {t("landing.nav.platform_tagline")}
            </span>
          </div>

          {/* Center: Floating Glass Navigation Pill Rail (desktop >= lg prevents tablet Kannada overflow) */}
          <nav
            aria-label={t("landing.nav.primary_aria", "Primary navigation")}
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-slate-100/80 border border-slate-200/85 shadow-inner"
          >
            <Link to="/" className={navLinkClass(isHomeActive)}>
              {t("nav.home")}
            </Link>

            {isAuthenticated && (
              <Link to={dashboardPath} className={navLinkClass(location.pathname === dashboardPath)}>
                {dashboardNavLabel}
              </Link>
            )}

            <Link
              to="/#categories"
              onClick={(e) => handleAnchorNav(e, "categories")}
              className={navLinkClass(location.hash === "#categories")}
            >
              {t("landing.nav.categories", "Categories")}
            </Link>

            <Link
              to="/#how-it-works"
              onClick={(e) => handleAnchorNav(e, "how-it-works")}
              className={navLinkClass(location.hash === "#how-it-works")}
            >
              {t("landing.nav.how_it_works", "How it works")}
            </Link>
          </nav>

          {/* Right: Language toggle + User Chip / Auth CTAs */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <div className="[&_button]:min-h-[44px] [&_button]:px-2.5 flex items-center">
              <LanguageSwitcher />
            </div>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200/85">
                <NavUserChip user={user} className="hidden xl:inline-flex" />
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-sm font-display font-semibold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#091E4B] hover:to-[#1E40AF] rounded-full shadow-[0_4px_12px_-2px_rgba(15,42,92,0.28)] transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t("nav.dashboard")}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-sm font-display font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/60 hover:bg-rose-50 border border-rose-200/70 hover:border-rose-300 rounded-full transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t("nav.logout")}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200/85">
                <Link
                  to="/login"
                  className={cn(
                    "inline-flex items-center justify-center px-4 py-2 min-h-[44px] text-sm font-display font-semibold border rounded-full transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]",
                    location.pathname === "/login"
                      ? "bg-blue-50 text-[#0F2A5C] border-[#2563EB]/40"
                      : "text-[#0F2A5C] bg-white/85 border-slate-200/90 hover:border-[#2563EB]/40 hover:bg-blue-50/50"
                  )}
                >
                  {t("landing.nav.login", "Login")}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] text-sm font-display font-bold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#091E4B] hover:to-[#1E40AF] rounded-full shadow-[0_4px_12px_-2px_rgba(15,42,92,0.3)] transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  {t("landing.nav.sign_up", "Sign Up")}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile / Tablet right controls (< 1024px) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <div className="[&_button]:min-h-[44px] [&_button]:px-2.5 flex items-center">
              <LanguageSwitcher />
            </div>
            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              aria-label={
                mobileMenuOpen
                  ? t("landing.nav.close_menu", "Close navigation menu")
                  : t("landing.nav.open_menu", "Open navigation menu")
              }
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200/90 bg-white/90 text-[#0F2A5C] hover:bg-slate-50 shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Menu className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </Container>

      {/* Collapsible Mobile / Tablet Frosted Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="public-mobile-menu"
          ref={drawerRef}
          role="region"
          aria-label={t("landing.nav.mobile_menu_aria", "Mobile navigation")}
          className="lg:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-lg"
        >
          <Container className="py-4 space-y-3">
            {isAuthenticated && (
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <NavUserChip user={user} />
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                  MYSURU MCC
                </span>
              </div>
            )}

            <nav aria-label={t("landing.nav.mobile_links_aria", "Site links")} className="space-y-1">
              <Link to="/" className={mobileNavLinkClass}>
                {t("nav.home")}
              </Link>

              {isAuthenticated && (
                <Link to={dashboardPath} className={mobileNavLinkClass}>
                  {dashboardNavLabel}
                </Link>
              )}

              <Link
                to="/#categories"
                onClick={(e) => handleAnchorNav(e, "categories")}
                className={mobileNavLinkClass}
              >
                {t("landing.nav.categories", "Categories")}
              </Link>

              <Link
                to="/#how-it-works"
                onClick={(e) => handleAnchorNav(e, "how-it-works")}
                className={mobileNavLinkClass}
              >
                {t("landing.nav.how_it_works", "How it works")}
              </Link>
            </nav>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 text-sm font-display font-semibold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#091E4B] hover:to-[#1E40AF] rounded-xl shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t("nav.dashboard")}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 text-sm font-display font-semibold text-rose-600 bg-rose-50/80 hover:bg-rose-100/80 border border-rose-200/80 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t("nav.logout")}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 text-sm font-display font-bold text-white bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] hover:from-[#091E4B] hover:to-[#1E40AF] rounded-xl shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    {t("landing.nav.sign_up", "Sign Up")}
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 text-sm font-display font-semibold text-[#0F2A5C] bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    {t("landing.nav.login", "Login")}
                  </Link>
                </>
              )}
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
